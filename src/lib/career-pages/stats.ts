import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany } from "@/models/MonitoredCompany";
import { ScrapeLog } from "@/models/ScrapeLog";
import { TrackedJob } from "@/models/TrackedJob";
import { discoveryStats } from "./discovery";
import { getPublishing } from "./jobs";

const DAY = 86_400_000;

export type EngineStats = {
  companies: { total: number; active: number; paused: number; failed: number; unsupported: number; due: number };
  last24h: { checks: number; succeeded: number; outcomes: Record<string, number>; avgMs: number; jobsFound: number; newJobs: number; closedJobs: number; published: number; duplicates: number };
  jobs: { open: number; queued: number; published30d: number; published7d: number; monthlyPace: number };
  // perDay and leftToday are null when there is no daily limit.
  publishing: { enabled: boolean; perDay: number | null; leftToday: number | null };
  discovery: Awaited<ReturnType<typeof discoveryStats>>;
  attention: { id: string; name: string; status: string; outcome: string | null; error: string; failures: number; lastCheckedAt: string | null }[];
};

// Everything the Career pages dashboard shows, in a handful of queries.
export async function engineStats(now = new Date()): Promise<EngineStats> {
  await connectDB();
  const t = now.getTime();
  const since = (days: number) => new Date(t - days * DAY);
  const [statusCounts, unsupported, due, logs, open, queued, pub30, pub7, pub1, publishing, discovery, attention] = await Promise.all([
    MonitoredCompany.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    MonitoredCompany.countDocuments({ careerPageType: "unsupported" }),
    MonitoredCompany.countDocuments({ status: "active", nextCheckAt: { $lte: now } }),
    ScrapeLog.aggregate<{ _id: string; n: number; ms: number; found: number; fresh: number; closed: number; published: number; dupes: number }>([
      { $match: { createdAt: { $gte: since(1) } } },
      {
        $group: {
          _id: "$outcome",
          n: { $sum: 1 },
          ms: { $sum: "$durationMs" },
          found: { $sum: "$jobsFound" },
          fresh: { $sum: "$newJobs" },
          closed: { $sum: "$closedJobs" },
          published: { $sum: "$published" },
          dupes: { $sum: "$duplicates" },
        },
      },
    ]),
    TrackedJob.countDocuments({ closedAt: null }),
    TrackedJob.countDocuments({ publication: "queued" }),
    TrackedJob.countDocuments({ publishedAt: { $gte: since(30) } }),
    TrackedJob.countDocuments({ publishedAt: { $gte: since(7) } }),
    TrackedJob.countDocuments({ publishedAt: { $gte: since(1) } }),
    getPublishing(),
    discoveryStats(now),
    MonitoredCompany.find({ $or: [{ status: "failed" }, { status: "active", consecutiveFailures: { $gt: 0 } }] })
      .sort({ status: 1, consecutiveFailures: -1 })
      .limit(15)
      .select("name status lastOutcome lastError consecutiveFailures lastCheckedAt")
      .lean() as unknown as Promise<{ _id: unknown; name: string; status: string; lastOutcome?: string; lastError?: string; consecutiveFailures: number; lastCheckedAt?: Date }[]>,
  ]);
  const by = Object.fromEntries(statusCounts.map((s) => [s._id, s.n]));
  const sum = (k: "n" | "ms" | "found" | "fresh" | "closed" | "published" | "dupes") => logs.reduce((a, l) => a + l[k], 0);
  const checks = sum("n");
  return {
    companies: {
      total: statusCounts.reduce((a, s) => a + s.n, 0),
      active: by.active ?? 0,
      paused: by.paused ?? 0,
      failed: by.failed ?? 0,
      unsupported,
      due,
    },
    last24h: {
      checks,
      succeeded: logs.filter((l) => l._id === "ok" || l._id === "not_modified").reduce((a, l) => a + l.n, 0),
      outcomes: Object.fromEntries(logs.map((l) => [l._id, l.n])),
      avgMs: checks ? Math.round(sum("ms") / checks) : 0,
      jobsFound: sum("found"),
      newJobs: sum("fresh"),
      closedJobs: sum("closed"),
      published: sum("published"),
      duplicates: sum("dupes"),
    },
    jobs: {
      open,
      queued,
      published30d: pub30,
      published7d: pub7,
      // This week's rate, over a month.
      monthlyPace: Math.round((pub7 / 7) * 30),
    },
    discovery,
    publishing: {
      enabled: publishing.enabled,
      perDay: Number.isFinite(publishing.perDay) ? publishing.perDay : null,
      leftToday: Number.isFinite(publishing.perDay) ? Math.max(0, publishing.perDay - pub1) : null,
    },
    attention: attention.map((c) => ({
      id: String(c._id),
      name: c.name,
      status: c.status,
      outcome: c.lastOutcome ?? null,
      error: c.lastError ?? "",
      failures: c.consecutiveFailures,
      lastCheckedAt: c.lastCheckedAt ? c.lastCheckedAt.toISOString() : null,
    })),
  };
}
