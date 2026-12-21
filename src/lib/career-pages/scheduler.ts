import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany } from "@/models/MonitoredCompany";
import { checkCompany } from "./check";
import { defaultDeps, type Deps } from "./http";
import { discover } from "./discovery";
import { publishQueued, purgeClosedTexts, refreshJobPages } from "./jobs";
import { fillMissingTexts } from "./texts";

const LEASE_MS = 10 * 60_000;

export type RunReport = {
  checked: number;
  outcomes: Record<string, number>;
  jobsFound: number;
  newJobs: number;
  closedJobs: number;
  published: number;
  duplicates: number;
  errors: { company: string; error: string }[];
  // Companies still due when the run stopped (picked up next hour).
  stillDue: number;
  // Companies found and added automatically this run.
  discovered: { checked: number; added: number; names: string[] } | null;
  durationMs: number;
};

// Every company's Workday board is read through one shared, slow lane (a request every 2 seconds), so a second
// worker on Workday would only wait in it while other companies wait for a worker.
const ONE_AT_A_TIME = "workday";

// Takes the most overdue active company no other run holds, and holds it for ten minutes.
async function claim(now: Date, only?: string[], skipType?: string) {
  return (await MonitoredCompany.findOneAndUpdate(
    {
      status: "active",
      nextCheckAt: { $lte: now },
      $or: [{ leaseUntil: null }, { leaseUntil: { $lt: now } }],
      ...(only ? { _id: { $in: only } } : {}),
      ...(skipType ? { careerPageType: { $ne: skipType } } : {}),
    },
    { $set: { leaseUntil: new Date(now.getTime() + LEASE_MS) } },
    { sort: { nextCheckAt: 1 }, returnDocument: "after" }
  )
    .select("_id name careerPageType")
    .lean()) as { _id: unknown; name: string; careerPageType: string } | null;
}

// Checks every company that's due, a few at a time, until the time budget is spent; then publishes queued jobs
// with what's left of the day's allowance. Runs hourly; a company not reached this hour is first in line next hour.
// No new check starts after budgetMs, discovery has the next discoverMs, and publishing (the slow part: each job's description is read from its
// board) stops publishGraceMs later, leaving the rest queued, so a run ends well within Vercel's 300-second limit.
export async function runDueChecks(
  // only: just these companies (tests and trial runs).
  // discoverMs: time for finding new companies after the checks (0 turns it off for this run).
  opts: { budgetMs?: number; discoverMs?: number; publishGraceMs?: number; concurrency?: number; publishLimit?: number; logos?: boolean; only?: string[] } = {},
  deps: Deps = defaultDeps
): Promise<RunReport> {
  const { budgetMs = 150_000, discoverMs = 50_000, publishGraceMs = 40_000, concurrency = 6, publishLimit = 5_000, logos = true } = opts;
  await connectDB();
  const started = Date.now();
  const deadline = started + budgetMs + discoverMs + publishGraceMs;
  const report: RunReport = { checked: 0, outcomes: {}, jobsFound: 0, newJobs: 0, closedJobs: 0, published: 0, duplicates: 0, errors: [], stillDue: 0, discovered: null, durationMs: 0 };

  let slowLaneBusy = false;
  async function worker() {
    while (Date.now() - started < budgetMs) {
      const skipType = slowLaneBusy ? ONE_AT_A_TIME : undefined;
      const company = await claim(new Date(), opts.only, skipType);
      if (!company) {
        // Only Workday companies are left and one is being read: this worker's done.
        return;
      }
      const slow = company.careerPageType === ONE_AT_A_TIME;
      if (slow) slowLaneBusy = true;
      try {
        const r = await checkCompany(String(company._id), { trigger: "scheduled", logos, deadline }, deps);
        if ("result" in r) {
          report.checked++;
          report.outcomes[r.result.outcome] = (report.outcomes[r.result.outcome] ?? 0) + 1;
          report.jobsFound += r.result.jobsFound;
          report.newJobs += r.result.newJobs;
          report.closedJobs += r.result.closedJobs;
          report.published += r.result.published;
          report.duplicates += r.result.duplicates;
        }
      } catch (err) {
        // Something unexpected (not a site's failure, which checkCompany records): try again in an hour.
        report.errors.push({ company: company.name, error: String((err as Error)?.message ?? err).slice(0, 300) });
        await MonitoredCompany.updateOne({ _id: company._id }, { $set: { nextCheckAt: new Date(Date.now() + 3_600_000) } });
      } finally {
        if (slow) slowLaneBusy = false;
        await MonitoredCompany.updateOne({ _id: company._id }, { $unset: { leaseUntil: "" } });
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));

  // Companies to add: found in public job lists and checked for open jobs, anywhere. New ones are checked next run.
  if (discoverMs > 0 && !opts.only) {
    try {
      const d = await discover({ budgetMs: Math.max(0, started + budgetMs + discoverMs - Date.now()), deps });
      if (d.verify) report.discovered = { checked: d.verify.checked, added: d.verify.added, names: d.verify.names.slice(0, 50) };
      // A list that couldn't be read shows in the run's errors, rather than quietly adding nothing.
      for (const e of d.refresh?.errors ?? []) report.errors.push({ company: "(company lists)", error: e });
    } catch (err) {
      report.errors.push({ company: "(finding new companies)", error: String((err as Error)?.message ?? err).slice(0, 300) });
    }
  }

  // Jobs left in the queue by the per-company limit, or by earlier runs.
  const pub = await publishQueued({ limit: publishLimit, deps, logos, deadline });
  report.published += pub.published;
  report.duplicates += pub.duplicates;
  // Recent jobs whose full description is still missing (their board didn't answer when they were published).
  const filled = opts.only ? { slugs: [] } : await fillMissingTexts({ limit: 1_000, deadline, deps });
  refreshJobPages([...pub.slugs, ...filled.slugs]);
  if (!opts.only) await purgeClosedTexts();

  report.stillDue = await MonitoredCompany.countDocuments({ status: "active", nextCheckAt: { $lte: new Date() } });
  report.durationMs = Date.now() - started;
  return report;
}
