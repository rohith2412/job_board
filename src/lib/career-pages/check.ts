import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany, type IMonitoredCompany } from "@/models/MonitoredCompany";
import { ScrapeLog } from "@/models/ScrapeLog";
import { extractJobs, type Extraction } from "./extract";
import { inRegion, locationLabel } from "./extract/normalize";
import { defaultDeps, type Deps } from "./http";
import { PUBLISH_PER_CHECK, publishQueued, refreshJobPages, syncTrackedJobs } from "./jobs";
import { afterCheck } from "./policy";
import { FREQUENCY_HOURS, toPublicCompany, type PublicCompany } from "./registry";

// Job systems with one limit for all their companies: twice a day each, however high the company's priority.
export const SHARED_LIMIT_HOURS = 12;
const SHARED_LIMIT: readonly string[] = ["workday", "workable"];

export type CheckSummary = {
  outcome: string;
  statusCode?: number;
  error: string;
  finalUrl: string;
  method: string | null;
  source: string;
  requests: number;
  bytes: number;
  durationMs: number;
  changed: boolean;
  complete: boolean;
  jobsFound: number;
  jobsInRegion: number;
  newJobs: number;
  changedJobs: number;
  closedJobs: number;
  published: number;
  duplicates: number;
  // True when far fewer jobs came back than before, so none were closed.
  suspicious: boolean;
  // A few of the US and Canada jobs found, to see at a glance that reading works.
  sample: { title: string; location: string; url: string }[];
};

type Company = IMonitoredCompany & { _id: Types.ObjectId };

// What the company record learns from a read: which board it uses (if found on its page) and how many jobs it has.
function learned(company: Company, x: Extraction) {
  const patch: Record<string, unknown> = {};
  if (x.detected) {
    patch.careerPageType = x.detected.type;
    patch.atsToken = x.detected.token;
  } else if (x.outcome === "ok" && x.method === "jsonld") {
    patch.careerPageType = "jsonld";
  } else if (x.outcome === "unsupported" && company.careerPageType === "unknown") {
    patch.careerPageType = "unsupported";
  }
  if (x.jobs) {
    patch.lastJobCount = x.jobs.length;
    patch.lastRegionJobCount = x.jobs.filter(inRegion).length;
  }
  return patch;
}

export function summarize(x: Extraction): CheckSummary {
  const ours = (x.jobs ?? []).filter(inRegion);
  return {
    outcome: x.outcome,
    statusCode: x.statusCode,
    error: x.error,
    finalUrl: x.finalUrl,
    method: x.method,
    source: x.source,
    requests: x.requests,
    bytes: x.bytes,
    durationMs: x.durationMs,
    changed: x.changed,
    complete: x.complete,
    jobsFound: x.jobs?.length ?? 0,
    jobsInRegion: ours.length,
    newJobs: 0,
    changedJobs: 0,
    closedJobs: 0,
    published: 0,
    duplicates: 0,
    suspicious: false,
    sample: ours.slice(0, 5).map((j) => ({ title: j.title, location: locationLabel(j), url: j.url })),
  };
}

// Checks one company now: reads its open jobs, records what's new, changed or closed, publishes new jobs (within
// the day's allowance), logs the result and updates the company's state.
export async function checkCompany(
  id: string,
  { trigger, logos = true, deadline }: { trigger: "manual" | "scheduled"; logos?: boolean; deadline?: number },
  deps: Deps = defaultDeps
): Promise<{ company: PublicCompany; result: CheckSummary } | { error: string; status: number }> {
  if (!isValidObjectId(id)) return { error: "No such company.", status: 404 };
  await connectDB();
  const company = (await MonitoredCompany.findById(id).lean()) as Company | null;
  if (!company) return { error: "No such company.", status: 404 };

  const x = await extractJobs(company, deps);
  const summary = summarize(x);
  if (x.outcome === "ok" || x.outcome === "not_modified") {
    const sync = await syncTrackedJobs(company, x);
    const pub = await publishQueued({ company: company._id, limit: PUBLISH_PER_CHECK, deps, logos, deadline });
    // Closed jobs first: their pages are cached until refreshed, and must stop showing the role.
    refreshJobPages([...sync.closedSlugs, ...pub.slugs]);
    Object.assign(summary, { newJobs: sync.new, changedJobs: sync.changed, closedJobs: sync.closed, published: pub.published, duplicates: pub.duplicates, suspicious: sync.suspicious });
  }
  // The current schedule for the company's priority, also for companies saved under an older one. Workday boards
  // are read 20 jobs a request at a request every 2 seconds, through one lane for all of them, and Workable answers
  // only a few hundred requests a run: twice a day each.
  const frequencyHours = Math.max(
    FREQUENCY_HOURS[company.priority as keyof typeof FREQUENCY_HOURS] ?? company.frequencyHours,
    SHARED_LIMIT.includes(company.careerPageType) ? SHARED_LIMIT_HOURS : 0
  );
  const patch = { ...afterCheck({ ...company, frequencyHours }, x), ...learned(company, x), frequencyHours };
  const [updated] = await Promise.all([
    MonitoredCompany.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean(),
    ScrapeLog.create({
      company: company._id,
      url: company.careerPageUrl,
      finalUrl: x.finalUrl,
      outcome: x.outcome,
      statusCode: x.statusCode,
      durationMs: x.durationMs,
      bytes: x.bytes,
      changed: x.changed,
      attempts: x.requests,
      error: x.error.slice(0, 500),
      trigger,
      method: x.method ?? "",
      source: x.source,
      requests: x.requests,
      jobsFound: summary.jobsFound,
      jobsInRegion: summary.jobsInRegion,
      newJobs: summary.newJobs,
      changedJobs: summary.changedJobs,
      closedJobs: summary.closedJobs,
      published: summary.published,
      duplicates: summary.duplicates,
    }),
  ]);
  if (!updated) return { error: "No such company.", status: 404 };
  return { company: toPublicCompany(updated as unknown as Company), result: summary };
}

export type PublicLog = {
  id: string;
  at: string;
  outcome: string;
  statusCode: number | null;
  durationMs: number;
  bytes: number;
  changed: boolean;
  attempts: number;
  error: string;
  trigger: string;
  finalUrl: string;
  method: string;
  jobsFound: number;
  jobsInRegion: number;
  newJobs: number;
  closedJobs: number;
  published: number;
};

// A company's most recent checks, newest first.
export async function recentLogs(id: string, limit = 20): Promise<PublicLog[] | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const logs = (await ScrapeLog.find({ company: id }).sort({ createdAt: -1 }).limit(limit).lean()) as unknown as {
    _id: Types.ObjectId;
    createdAt: Date;
    outcome: string;
    statusCode?: number;
    durationMs: number;
    bytes: number;
    changed: boolean;
    attempts: number;
    error: string;
    trigger: string;
    finalUrl: string;
    method?: string;
    jobsFound?: number;
    jobsInRegion?: number;
    newJobs?: number;
    closedJobs?: number;
    published?: number;
  }[];
  return logs.map((l) => ({
    id: String(l._id),
    at: l.createdAt.toISOString(),
    outcome: l.outcome,
    statusCode: l.statusCode ?? null,
    durationMs: l.durationMs,
    bytes: l.bytes,
    changed: l.changed,
    attempts: l.attempts,
    error: l.error,
    trigger: l.trigger,
    finalUrl: l.finalUrl,
    method: l.method ?? "",
    jobsFound: l.jobsFound ?? 0,
    jobsInRegion: l.jobsInRegion ?? 0,
    newJobs: l.newJobs ?? 0,
    closedJobs: l.closedJobs ?? 0,
    published: l.published ?? 0,
  }));
}
