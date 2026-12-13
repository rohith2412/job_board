import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany, type IMonitoredCompany } from "@/models/MonitoredCompany";
import { ScrapeLog } from "@/models/ScrapeLog";
import { fetchCareerPage, type FetchResult } from "./fetcher";
import { defaultDeps, type Deps } from "./http";
import { afterCheck } from "./policy";
import { toPublicCompany, type PublicCompany } from "./registry";

export type CheckSummary = Omit<FetchResult, "body" | "etag" | "lastModified" | "contentHash">;

// Checks one company's career page now: fetches it, logs the result and updates the company's state.
// Reading jobs from the page comes later; this records only whether and how the page could be fetched.
export async function checkCompany(
  id: string,
  { trigger }: { trigger: "manual" | "scheduled" },
  deps: Deps = defaultDeps
): Promise<{ company: PublicCompany; result: CheckSummary } | { error: string; status: number }> {
  if (!isValidObjectId(id)) return { error: "No such company.", status: 404 };
  await connectDB();
  const company = (await MonitoredCompany.findById(id).lean()) as (IMonitoredCompany & { _id: Types.ObjectId }) | null;
  if (!company) return { error: "No such company.", status: 404 };

  const result = await fetchCareerPage(company.careerPageUrl, { etag: company.etag, lastModified: company.lastModified, contentHash: company.contentHash }, {}, deps);
  const patch = afterCheck(company, result);
  const [updated] = await Promise.all([
    MonitoredCompany.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean(),
    ScrapeLog.create({
      company: company._id,
      url: company.careerPageUrl,
      finalUrl: result.finalUrl,
      outcome: result.outcome,
      statusCode: result.statusCode,
      durationMs: result.durationMs,
      bytes: result.bytes,
      changed: result.changed,
      attempts: result.attempts,
      error: result.error.slice(0, 500),
      trigger,
    }),
  ]);
  if (!updated) return { error: "No such company.", status: 404 };
  const summary: CheckSummary = {
    outcome: result.outcome,
    statusCode: result.statusCode,
    finalUrl: result.finalUrl,
    redirects: result.redirects,
    durationMs: result.durationMs,
    bytes: result.bytes,
    attempts: result.attempts,
    error: result.error,
    contentType: result.contentType,
    changed: result.changed,
    retryAfterMs: result.retryAfterMs,
    crawlDelaySec: result.crawlDelaySec,
  };
  return { company: toPublicCompany(updated as unknown as IMonitoredCompany & { _id: Types.ObjectId }), result: summary };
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
  }));
}
