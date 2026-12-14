import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { clearRobotsCache } from "../robots";
import { fakeDeps, html } from "./fakes";

// Reads and writes the registry in the demo database (npm run test:demo). Skipped otherwise, and it refuses to
// run against any database whose name doesn't end in "_demo".
const enabled = process.env.DEMO_DB_TESTS === "1";
const RUN = `t${Date.now().toString(36)}`;
const page = (n: number) => `https://careers-${RUN}-${n}.example-test-company.com/jobs`;

describe.skipIf(!enabled)("registry in the demo database", () => {
  let reg: typeof import("../registry");

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    reg = await import("../registry");
  });

  afterAll(async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { ScrapeLog } = await import("@/models/ScrapeLog");
    const ids = (await MonitoredCompany.find({ careerPageUrl: { $regex: `careers-${RUN}-` } }).select("_id").lean()).map((c) => c._id);
    const { TrackedJob } = await import("@/models/TrackedJob");
    await ScrapeLog.deleteMany({ company: { $in: ids } });
    await TrackedJob.deleteMany({ company: { $in: ids } });
    await MonitoredCompany.deleteMany({ _id: { $in: ids } });
    await mongoose.disconnect();
  });

  it("adds a company and refuses the same page twice", async () => {
    const first = await reg.addCompany({ name: `Acme ${RUN}`, careerPageUrl: page(1) });
    expect("company" in first && first.company.status).toBe("active");
    const again = await reg.addCompany({ name: `Acme again ${RUN}`, careerPageUrl: `${page(1)}/?utm_source=x` });
    expect(again).toEqual({ error: `Acme ${RUN} already uses this career page.`, status: 409 });
  });

  it("refuses a job board the daily feeds already read", async () => {
    const r = await reg.addCompany({ name: "Stripe", careerPageUrl: "https://boards.greenhouse.io/stripe" });
    expect("error" in r && r.status).toBe(409);
  });

  it("previews an import without saving, then imports, then adds nothing the second time", async () => {
    const csv = ["name,career_page_url,priority", `Beta ${RUN},${page(2)},high`, `Gamma ${RUN},${page(3)},`, `Dup ${RUN},${page(2)},`, `Bad ${RUN},localhost/jobs,`, `Acme ${RUN},${page(1)},`].join("\n");
    const preview = await reg.importCompanies(csv, { dryRun: true });
    expect(preview.accepted.map((a) => a.row)).toEqual([2, 3]);
    expect(preview.skipped.map((s) => s.row)).toEqual([4, 5, 6]);
    expect(preview.added).toBe(0);
    expect((await reg.listCompanies({ q: `Beta ${RUN}` })).matching).toBe(0);

    const done = await reg.importCompanies(csv, { dryRun: false });
    expect(done.added).toBe(2);
    const twice = await reg.importCompanies(csv, { dryRun: false });
    expect(twice.added).toBe(0);
  });

  it("lists, pauses, resumes, edits and removes", async () => {
    const list = await reg.listCompanies({ q: RUN });
    expect(list.matching).toBe(3);
    const beta = list.companies.find((c) => c.name === `Beta ${RUN}`)!;
    expect(beta.frequencyHours).toBe(6);

    const paused = await reg.updateCompany(beta.id, { status: "paused" });
    expect("company" in paused && paused.company.status).toBe("paused");
    expect((await reg.listCompanies({ q: RUN, status: "paused" })).matching).toBe(1);
    const resumed = await reg.updateCompany(beta.id, { status: "active" });
    expect("company" in resumed && resumed.company.status).toBe("active");

    const clash = await reg.updateCompany(beta.id, { careerPageUrl: page(1) });
    expect("error" in clash && clash.status).toBe(409);
    const moved = await reg.updateCompany(beta.id, { careerPageUrl: page(4), priority: "standard" });
    expect("company" in moved && moved.company.careerPageUrl).toBe(page(4));
    expect("company" in moved && moved.company.frequencyHours).toBe(24);

    expect(await reg.updateCompany(beta.id, { status: "failed" })).toEqual({ error: "Status can be set to active or paused.", status: 400 });
    expect(await reg.removeCompany(beta.id)).toBe(true);
    expect(await reg.removeCompany(beta.id)).toBe(false);
  });

  it("checks a page, logs it, and backs off after a failure", async () => {
    const { checkCompany, recentLogs } = await import("../check");
    const added = await reg.addCompany({ name: `Delta ${RUN}`, careerPageUrl: page(5) });
    if (!("company" in added)) throw new Error(added.error);
    const id = added.company.id;
    clearRobotsCache();
    const posting = `<script type="application/ld+json">{"@type":"JobPosting","title":"Chef","jobLocation":{"address":{"addressLocality":"Boston","addressRegion":"MA"}}}</script>`;
    const up = fakeDeps({ [page(5)]: () => html(posting, { headers: { etag: '"a"' } }) });
    const ok = await checkCompany(id, { trigger: "manual" }, up.deps);
    if (!("company" in ok)) throw new Error(ok.error);
    expect(ok.result.outcome).toBe("ok");
    expect(ok.result).toMatchObject({ jobsFound: 1, jobsInRegion: 1, method: "jsonld" });
    expect(ok.company).toMatchObject({ careerPageType: "jsonld", lastJobCount: 1 });
    expect(ok.company.lastOutcome).toBe("ok");
    expect(ok.company.lastCheckedAt).not.toBeNull();

    const down = fakeDeps({ [page(5)]: () => new Response("no", { status: 403 }) });
    const bad = await checkCompany(id, { trigger: "scheduled" }, down.deps);
    if (!("company" in bad)) throw new Error(bad.error);
    expect(bad.company.lastOutcome).toBe("blocked");
    expect(bad.company.consecutiveFailures).toBe(1);
    expect(new Date(bad.company.nextCheckAt!).getTime() - Date.now()).toBeGreaterThan(23 * 3_600_000);

    const logs = await recentLogs(id);
    expect(logs?.map((l) => [l.outcome, l.trigger])).toEqual([
      ["blocked", "scheduled"],
      ["ok", "manual"],
    ]);
  });
});
