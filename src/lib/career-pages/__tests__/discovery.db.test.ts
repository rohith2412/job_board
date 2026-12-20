import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { resetHostSpacing } from "../fetcher";
import { clearRobotsCache } from "../robots";
import { fakeDeps, json } from "./fakes";

// Finding and adding companies in the demo database (npm run test:demo); refuses any other database.
const enabled = process.env.DEMO_DB_TESTS === "1";
const RUN = `d${Date.now().toString(36)}`;
const job = (id: number, place: string) => ({ id, title: `Role ${id}`, location: { name: place }, absolute_url: `https://x.test/${RUN}/${id}` });

describe.skipIf(!enabled)("finding companies in the demo database", () => {
  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    await (await import("@/lib/mongodb")).connectDB();
    const { DiscoveredBoard } = await import("@/models/DiscoveredBoard");
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    await MonitoredCompany.create({ name: `Known ${RUN}`, careerPageUrl: `https://jobs.lever.co/known${RUN}`, careerPageType: "lever", atsToken: `known${RUN}` });
    const boards = [
      ["big", "Big"],
      ["small", "Small"],
      ["gone", "Gone"],
      ["dupe", "Known"],
      ["busy", "Busy"],
    ];
    await DiscoveredBoard.insertMany(
      boards.map(([t, name], i) => ({ key: `greenhouse:${t}${RUN}`, type: "greenhouse", token: `${t}${RUN}`, name: `${name} ${RUN}`, source: "test", regionHits: 1_000_000 - i }))
    );
  });

  afterAll(async () => {
    const { DiscoveredBoard } = await import("@/models/DiscoveredBoard");
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    await DiscoveredBoard.deleteMany({ key: { $regex: RUN } });
    await MonitoredCompany.deleteMany({ name: { $regex: RUN } });
    await mongoose.disconnect();
  });

  it("adds boards with enough US/Canada jobs and records why the rest weren't", async () => {
    clearRobotsCache();
    resetHostSpacing();
    const api = (t: string) => `https://boards-api.greenhouse.io/v1/boards/${t}${RUN}/jobs`;
    const { deps } = fakeDeps({
      [api("big")]: () => json({ jobs: [job(1, "Austin, TX"), job(2, "Toronto, ON"), job(3, "Remote - US"), job(4, "Berlin")] }),
      [api("small")]: () => json({ jobs: [job(1, "London, UK"), job(2, "Paris")] }),
      [api("busy")]: () => json({ error: "slow down" }, { status: 429, headers: { "retry-after": "60" } }),
    });
    const { verifyCandidates } = await import("../discovery");
    const r = await verifyCandidates({ budgetMs: 20_000, concurrency: 1, deps });
    expect(r).toMatchObject({ added: 1, tooFew: 1, unreadable: 1, exists: 1, deferred: 1 });
    expect(r.names).toEqual([`Big ${RUN}`]);

    const { DiscoveredBoard } = await import("@/models/DiscoveredBoard");
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const status = Object.fromEntries(((await DiscoveredBoard.find({ key: { $regex: RUN } }).lean()) as unknown as { token: string; status: string }[]).map((b) => [b.token.replace(RUN, ""), b.status]));
    // A board that said "slow down" goes back in line, to be tried again a day later.
    expect(status).toEqual({ big: "added", small: "too_few", gone: "unreadable", dupe: "exists", busy: "candidate" });
    expect(await MonitoredCompany.findOne({ name: `Big ${RUN}` }).lean()).toMatchObject({ source: "discovered", careerPageType: "greenhouse", status: "active" });

    // Not before a day has passed, so it can't hold up the boards behind it; then it's tried again.
    expect((await verifyCandidates({ budgetMs: 5_000, deps })).checked).toBe(0);
    expect((await verifyCandidates({ budgetMs: 5_000, deps, now: new Date(Date.now() + 25 * 3_600_000) })).deferred).toBe(1);
  });

  it("leaves every Workday board alone for a day after one refusal", async () => {
    clearRobotsCache();
    resetHostSpacing();
    const { DiscoveredBoard } = await import("@/models/DiscoveredBoard");
    const { verifyCandidates } = await import("../discovery");
    await DiscoveredBoard.insertMany(
      ["wa", "wb"].map((t, i) => ({ key: `workday:${t}${RUN}.wd1/jobs`, type: "workday", token: `${t}${RUN}.wd1/Jobs`, name: `${t} ${RUN}`, source: "test", regionHits: 2_000_000 - i }))
    );
    const refuse = () => json({ error: "slow down" }, { status: 429 });
    const api = (t: string) => `https://${t}${RUN}.wd1.myworkdayjobs.com/wday/cxs/${t}${RUN}/Jobs/jobs`;
    const { deps, calls } = fakeDeps({ [api("wa")]: refuse, [api("wb")]: refuse });
    const asked = () => calls.filter((c) => c.url.endsWith("/Jobs/jobs")).length;
    await verifyCandidates({ budgetMs: 5_000, concurrency: 1, deps });
    expect(asked()).toBe(1);
    await verifyCandidates({ budgetMs: 5_000, concurrency: 1, deps });
    expect(asked()).toBe(1);
    await verifyCandidates({ budgetMs: 5_000, concurrency: 1, deps, now: new Date(Date.now() + 25 * 3_600_000) });
    expect(asked()).toBe(2);
  });
});
