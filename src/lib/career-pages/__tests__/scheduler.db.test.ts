import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { fakeDeps, json } from "./fakes";

// The hourly run in the demo database (npm run test:demo); refuses any other database.
const enabled = process.env.DEMO_DB_TESTS === "1";
const RUN = `s${Date.now().toString(36)}`;

describe.skipIf(!enabled)("scheduled checks in the demo database", () => {
  const ids: string[] = [];

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    await (await import("@/lib/mongodb")).connectDB();
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    for (let i = 0; i < 4; i++) {
      const c = await MonitoredCompany.create({
        name: `Sched ${RUN} ${i}`,
        careerPageUrl: `https://boards.greenhouse.io/${RUN}${i}`,
        careerPageType: "greenhouse",
        atsToken: `${RUN}${i}`,
        // The last one isn't due yet.
        nextCheckAt: new Date(Date.now() + (i === 3 ? 3_600_000 : -60_000)),
        ...(i === 2 ? { status: "paused" } : {}),
      });
      ids.push(String(c._id));
    }
  });

  afterAll(async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { ScrapeLog } = await import("@/models/ScrapeLog");
    const { TrackedJob } = await import("@/models/TrackedJob");
    await ScrapeLog.deleteMany({ company: { $in: ids } });
    await TrackedJob.deleteMany({ company: { $in: ids } });
    await MonitoredCompany.deleteMany({ _id: { $in: ids } });
    await mongoose.disconnect();
  });

  it("checks each due, active company once even when two runs overlap", async () => {
    const { runDueChecks } = await import("../scheduler");
    const { ScrapeLog } = await import("@/models/ScrapeLog");
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const routes = Object.fromEntries(
      [0, 1, 2, 3].map((i) => [`https://boards-api.greenhouse.io/v1/boards/${RUN}${i}/jobs`, () => json({ jobs: [{ id: 1, title: "Old", location: { name: "Austin, TX" }, absolute_url: `https://x.test/${i}` }] })])
    );
    const { deps } = fakeDeps(routes);
    const [a, b] = await Promise.all([
      runDueChecks({ only: ids, logos: false, concurrency: 3, publishLimit: 0 }, deps),
      runDueChecks({ only: ids, logos: false, concurrency: 3, publishLimit: 0 }, deps),
    ]);
    expect(a.checked + b.checked).toBe(2);
    expect(a.errors.concat(b.errors)).toEqual([]);
    expect((await ScrapeLog.find({ company: { $in: ids } }).lean()).map((l) => String(l.company)).sort()).toEqual([ids[0], ids[1]].sort());
    const after = (await MonitoredCompany.find({ _id: { $in: ids } }).sort({ name: 1 }).lean()) as unknown as { leaseUntil?: Date; nextCheckAt: Date; lastJobCount: number }[];
    expect(after.every((c) => !c.leaseUntil)).toBe(true);
    expect(after[0].nextCheckAt.getTime()).toBeGreaterThan(Date.now() + 5.9 * 3_600_000);
    expect(after[0].nextCheckAt.getTime()).toBeLessThan(Date.now() + 6.1 * 3_600_000);
    expect(after[0].lastJobCount).toBe(1);

    const { engineStats } = await import("../stats");
    const stats = await engineStats();
    expect(stats.companies.total).toBeGreaterThanOrEqual(4);
    expect(stats.last24h.checks).toBeGreaterThanOrEqual(2);
    expect(stats.last24h.outcomes.ok).toBeGreaterThanOrEqual(2);
  });
});
