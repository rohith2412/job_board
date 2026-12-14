import { connectDB } from "@/lib/mongodb";
import { fillMissingLogos } from "./identity";
import { MonitoredCompany } from "@/models/MonitoredCompany";
import { checkCompany } from "./check";
import { defaultDeps, type Deps } from "./http";
import { discover } from "./discovery";
import { publishQueued, refreshJobPages } from "./jobs";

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

// Takes the most overdue active company no other run holds, and holds it for ten minutes.
async function claim(now: Date, only?: string[]) {
  return (await MonitoredCompany.findOneAndUpdate(
    { status: "active", nextCheckAt: { $lte: now }, $or: [{ leaseUntil: null }, { leaseUntil: { $lt: now } }], ...(only ? { _id: { $in: only } } : {}) },
    { $set: { leaseUntil: new Date(now.getTime() + LEASE_MS) } },
    { sort: { nextCheckAt: 1 }, returnDocument: "after" }
  )
    .select("_id name")
    .lean()) as { _id: unknown; name: string } | null;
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

  async function worker() {
    while (Date.now() - started < budgetMs) {
      const company = await claim(new Date(), opts.only);
      if (!company) return;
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
        await MonitoredCompany.updateOne({ _id: company._id }, { $unset: { leaseUntil: "" } });
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));

  // Companies to add: found in public job lists and checked for US/Canada jobs. New ones are checked next run.
  if (discoverMs > 0 && !opts.only) {
    try {
      const d = await discover({ budgetMs: Math.max(0, started + budgetMs + discoverMs - Date.now()), deps });
      if (d.verify) report.discovered = { checked: d.verify.checked, added: d.verify.added, names: d.verify.names.slice(0, 50) };
    } catch (err) {
      report.errors.push({ company: "(finding new companies)", error: String((err as Error)?.message ?? err).slice(0, 300) });
    }
  }

  // Jobs left in the queue by the per-company limit, or by earlier runs.
  const pub = await publishQueued({ limit: publishLimit, deps, logos, deadline });
  report.published += pub.published;
  report.duplicates += pub.duplicates;
  refreshJobPages(pub.slugs);

  // Logos for companies published before their logo could be found, with whatever time is left.
  if (logos && !opts.only && Date.now() < deadline - 10_000) {
    try {
      await fillMissingLogos({ deadline: deadline - 5_000, deps });
    } catch (err) {
      report.errors.push({ company: "(finding logos)", error: String((err as Error)?.message ?? err).slice(0, 300) });
    }
  }

  report.stillDue = await MonitoredCompany.countDocuments({ status: "active", nextCheckAt: { $lte: new Date() } });
  report.durationMs = Date.now() - started;
  return report;
}
