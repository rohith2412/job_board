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

// Every company's Workday board is read through one shared, slow lane (a request every 2 seconds), and Workable's
// through another (every 3), so each has one worker: a second would only wait in the lane while other companies wait for a worker.
const ONE_AT_A_TIME: readonly string[] = ["workday", "workable"];

// Workable's limit is about this computer, not the company asked. After this many "slow down" answers in a row, the
// Workable companies due soon all wait for a later run: asking each in turn would only prolong the limit.
const RESTS = "workable";
const SLOW_DOWNS_IN_A_ROW = 3;
const REST_MS = 3_600_000;

async function restCompanies(only?: string[]) {
  const until = new Date(Date.now() + REST_MS);
  await MonitoredCompany.updateMany(
    { status: "active", careerPageType: RESTS, nextCheckAt: { $lt: until }, ...(only ? { _id: { $in: only } } : {}) },
    { $set: { nextCheckAt: until } }
  );
}

// Takes the most overdue active company no other run holds, and holds it for ten minutes.
async function claim(now: Date, only?: string[], skipTypes: string[] = []) {
  return (await MonitoredCompany.findOneAndUpdate(
    {
      status: "active",
      nextCheckAt: { $lte: now },
      $or: [{ leaseUntil: null }, { leaseUntil: { $lt: now } }],
      ...(only ? { _id: { $in: only } } : {}),
      ...(skipTypes.length ? { careerPageType: { $nin: skipTypes } } : {}),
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

  let slowDowns = 0;
  async function worker(_: unknown, i: number) {
    const notMine = ONE_AT_A_TIME.filter((_type, lane) => lane % concurrency !== i);
    while (Date.now() - started < budgetMs) {
      const company = await claim(new Date(), opts.only, notMine);
      if (!company) {
        // Nothing is due, or only companies in another worker's slow lane: this worker's done.
        return;
      }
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
          if (company.careerPageType === RESTS) {
            slowDowns = r.result.outcome === "rate_limited" ? slowDowns + 1 : 0;
            if (slowDowns >= SLOW_DOWNS_IN_A_ROW) {
              await restCompanies(opts.only);
              slowDowns = 0;
            }
          }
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
