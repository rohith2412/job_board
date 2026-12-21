import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { resetHostSpacing } from "../fetcher";
import { clearRobotsCache } from "../robots";
import { fakeDeps, json } from "./fakes";

// Tracking, publishing and closing jobs in the demo database (npm run test:demo); refuses any other database.
const enabled = process.env.DEMO_DB_TESTS === "1";
const RUN = `t${Date.now().toString(36)}`;
const TOKEN = `acme${RUN}`;
const NAME = `Acme ${RUN}`;
const DAY = 86_400_000;

type GhJob = { id: number; title: string; location: { name: string }; absolute_url: string; first_published?: string };
const gh = (id: number, title: string, place: string, daysAgo?: number): GhJob => ({
  id,
  title,
  location: { name: place },
  absolute_url: `https://job-boards.greenhouse.io/${TOKEN}/jobs/${id}`,
  ...(daysAgo === undefined ? {} : { first_published: new Date(Date.now() - daysAgo * DAY).toISOString() }),
});

describe.skipIf(!enabled)("tracking and publishing jobs in the demo database", () => {
  let listed: GhJob[] = [];
  let companyId = "";
  let check: () => Promise<Record<string, unknown>>;
  let models: { SavedJob: typeof import("@/models/SavedJob").SavedJob; TrackedJob: typeof import("@/models/TrackedJob").TrackedJob };
  let publishingWas = true;

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { checkCompany } = await import("../check");
    const jobs = await import("../jobs");
    publishingWas = (await jobs.getPublishing()).enabled;
    await jobs.setPublishing(true);
    models = { SavedJob: (await import("@/models/SavedJob")).SavedJob, TrackedJob: (await import("@/models/TrackedJob")).TrackedJob };
    const c = await MonitoredCompany.create({ name: NAME, careerPageUrl: `https://boards.greenhouse.io/${TOKEN}`, careerPageType: "greenhouse", atsToken: TOKEN });
    companyId = String(c._id);
    const { deps } = fakeDeps({
      [`https://boards-api.greenhouse.io/v1/boards/${TOKEN}/jobs`]: () => json({ jobs: listed }),
      ...Object.fromEntries([1, 2, 3, 5, 6, 7, 8].map((id) => [`https://boards-api.greenhouse.io/v1/boards/${TOKEN}/jobs/${id}`, () => json({ content: `&lt;p&gt;About job ${id}&lt;/p&gt;` })])),
    });
    check = async () => {
      const r = await checkCompany(companyId, { trigger: "manual", logos: false }, deps);
      if (!("result" in r)) throw new Error(r.error);
      return r.result as unknown as Record<string, unknown>;
    };
  });

  beforeEach(() => {
    clearRobotsCache();
    resetHostSpacing();
  });

  afterAll(async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { ScrapeLog } = await import("@/models/ScrapeLog");
    const { setPublishing } = await import("../jobs");
    await setPublishing(publishingWas);
    await models.SavedJob.deleteMany({ company: NAME });
    await models.TrackedJob.deleteMany({ company: companyId });
    await ScrapeLog.deleteMany({ company: companyId });
    await MonitoredCompany.deleteMany({ _id: companyId });
    await mongoose.disconnect();
  });

  const saved = (id: number) => models.SavedJob.findOne({ link: `https://job-boards.greenhouse.io/${TOKEN}/jobs/${id}` }).lean() as Promise<Record<string, unknown> | null>;
  const tracked = (id: number) => models.TrackedJob.findOne({ company: companyId, externalId: String(id) }).lean() as Promise<Record<string, unknown> | null>;

  it("on the first read, publishes jobs posted in the last 7 days, in any country", async () => {
    listed = [gh(1, "Backend Engineer", "New York, NY", 2), gh(2, "Old Role", "Austin, TX", 60), gh(3, "Undated Role", "Toronto, ON"), gh(4, "London Role", "London, UK", 1)];
    const r = await check();
    expect(r).toMatchObject({ jobsFound: 4, newJobs: 3, published: 2 });
    expect(await saved(1)).toMatchObject({ title: "Backend Engineer", company: NAME, location: "New York, NY", featured: true, source: "Greenhouse", snippet: "About job 1" });
    // Dated by the company's own posting (2 days ago), not by when Reblet read it.
    const postedAgo = Date.now() - new Date((await saved(1))!.createdAt as Date).getTime();
    expect(Math.abs(postedAgo - 2 * DAY)).toBeLessThan(60_000);
    // Greenhouse says when a job was first posted, so one that's too old isn't even recorded.
    expect(await tracked(2)).toBeNull();
    expect(await tracked(3)).toMatchObject({ publication: "none", note: "listed before monitoring started" });
    expect(await saved(4)).toMatchObject({ featured: true, location: "London, UK" });
  });

  it("publishes jobs that appear later, once per role, and notices changes", async () => {
    listed = [...listed.filter((j) => j.id !== 3), gh(3, "Undated Role", "Vancouver, BC"), gh(5, "New Undated Role", "San Francisco, CA"), gh(6, "Backend Engineer", "Seattle, WA", 0)];
    const r = await check();
    expect(r).toMatchObject({ newJobs: 2, changedJobs: 1, published: 1, duplicates: 1 });
    expect(await saved(5)).toMatchObject({ featured: true });
    // No posting date on the board: dated when Reblet read it.
    expect(Date.now() - new Date((await saved(5))!.createdAt as Date).getTime()).toBeLessThan(5 * 60_000);
    expect(await tracked(6)).toMatchObject({ publication: "duplicate", note: "same role", jobSlug: (await saved(1))!.slug });
  });

  it("leaves off a job that appears later but was posted over 7 days ago", async () => {
    listed = [...listed, gh(9, "Ten Day Role", "Paris, France", 10), gh(10, "Fresh Paris Role", "Paris, France", 3)];
    expect(await check()).toMatchObject({ newJobs: 1, published: 1 });
    expect(await tracked(9)).toBeNull();
    expect(await saved(9)).toBeNull();
    expect(await saved(10)).toMatchObject({ featured: true, location: "Paris, France" });
  });

  it("skips a job another source already put on Reblet", async () => {
    await models.SavedJob.create({ slug: `existing-${RUN}`, title: "Existing", company: NAME, link: `https://job-boards.greenhouse.io/${TOKEN}/jobs/7`, source: "Greenhouse", featured: true });
    listed = [...listed, gh(7, "Existing", "Denver, CO", 1)];
    const r = await check();
    expect(r).toMatchObject({ newJobs: 1, published: 0, duplicates: 1 });
    expect(await tracked(7)).toMatchObject({ publication: "duplicate", note: "same link", jobSlug: `existing-${RUN}` });
  });

  it("closes a job after two reads without it, keeping the listing while another posting of the role is open", async () => {
    listed = listed.filter((j) => j.id !== 1);
    expect(await check()).toMatchObject({ closedJobs: 0 });
    expect(await tracked(1)).toMatchObject({ missedChecks: 1 });
    expect(await check()).toMatchObject({ closedJobs: 1 });
    expect((await tracked(1))?.closedAt).toBeInstanceOf(Date);
    expect(await saved(1)).toMatchObject({ featured: true });

    listed = listed.filter((j) => j.id !== 6);
    await check();
    expect(await check()).toMatchObject({ closedJobs: 1 });
    const closed = await saved(1);
    expect(closed).toMatchObject({ featured: false });
    expect(closed?.closedAt).toBeInstanceOf(Date);
  });

  it("reopens a job that comes back", async () => {
    listed = [...listed, gh(1, "Backend Engineer", "New York, NY", 2)];
    const r = await check();
    expect(r).toMatchObject({ newJobs: 0 });
    expect((await tracked(1))?.closedAt).toBeUndefined();
    expect(await saved(1)).toMatchObject({ featured: true });
  });

  it("closes nothing when a board suddenly comes back empty", async () => {
    const before = listed;
    listed = [];
    const r = await check();
    expect(r).toMatchObject({ suspicious: true, closedJobs: 0 });
    expect(await models.TrackedJob.countDocuments({ company: companyId, closedAt: null, missedChecks: { $gt: 0 } })).toBe(0);
    listed = before;
  });

  it("closes nothing when a board of mostly old, unrecorded jobs keeps coming back empty or nearly so", async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { syncTrackedJobs } = await import("../jobs");
    const c = await MonitoredCompany.create({ name: `${NAME} Old`, careerPageUrl: `https://boards.greenhouse.io/${TOKEN}old`, careerPageType: "greenhouse", atsToken: `${TOKEN}old` });
    const job = (id: number, daysAgo: number) => ({ externalId: `o${id}`, title: `Role ${id}`, url: `https://x.test/${id}`, locations: ["Austin, TX"], remote: false, department: "", employmentType: "", postedAt: new Date(Date.now() - daysAgo * DAY), description: "", salary: "" });
    const all = [job(1, 1), ...Array.from({ length: 29 }, (_, i) => job(i + 2, 60))];
    const read = async (jobs: typeof all) => syncTrackedJobs((await MonitoredCompany.findById(c._id).lean())!, { jobs, complete: true });
    try {
      expect(await read(all)).toMatchObject({ tracked: 30, new: 1, queued: 1 });
      expect(await models.TrackedJob.countDocuments({ company: c._id })).toBe(1);
      for (const broken of [[], [], [], all.slice(1, 4), all.slice(1, 4)]) expect(await read(broken)).toMatchObject({ suspicious: true, closed: 0 });
      // The job really taken down, the rest still there: closed on the second read, as usual.
      expect(await read(all.slice(1))).toMatchObject({ suspicious: false, closed: 0 });
      expect(await read(all.slice(1))).toMatchObject({ suspicious: false, closed: 1 });
    } finally {
      await models.TrackedJob.deleteMany({ company: c._id });
      await MonitoredCompany.deleteOne({ _id: c._id });
    }
  });

  it("still records old jobs from career sites, whose dates can change", async () => {
    const { syncTrackedJobs } = await import("../jobs");
    const { Types } = await import("mongoose");
    const id = new Types.ObjectId();
    const old = { externalId: "s1", title: "Old Role", url: "https://jobs.x.test/1", locations: [], remote: false, department: "", employmentType: "", postedAt: new Date(Date.now() - 60 * DAY), description: "", salary: "" };
    try {
      expect(await syncTrackedJobs({ _id: id, careerPageType: "sitemap" }, { jobs: [old], complete: true })).toMatchObject({ new: 1, queued: 0 });
      expect(await models.TrackedJob.findOne({ company: id }).lean()).toMatchObject({ publication: "none", note: "posted long ago" });
    } finally {
      await models.TrackedJob.deleteMany({ company: id });
    }
  });

  it("keeps the full text of a long job in D1, its start in MongoDB, and removes it two weeks after the job closes", async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { publishQueued, purgeClosedTexts, syncTrackedJobs } = await import("../jobs");
    const { readJobText } = await import("@/lib/job-text");
    const { JobContact } = await import("@/models/JobContact");
    const c = await MonitoredCompany.create({ name: `${NAME} Text`, careerPageUrl: `https://jobs.lever.co/${TOKEN}text`, careerPageType: "lever", atsToken: `${TOKEN}text` });
    const long = Array.from({ length: 60 }, (_, i) => `Paragraph ${i} says what the work is like, and who would enjoy doing it.`).join("\n\n");
    const job = (id: string, description: string) => ({ externalId: id, title: `Writer ${id}`, url: `https://x.test/${TOKEN}/${id}`, locations: ["Austin, TX"], remote: false, department: "", employmentType: "", postedAt: new Date(Date.now() - DAY), description, salary: "" });
    try {
      await syncTrackedJobs(c.toObject(), { jobs: [job("long", long), job("short", "A short note. Write to jobs@acme.com.")], complete: true });
      expect(await publishQueued({ company: c._id, limit: 10, logos: false })).toMatchObject({ published: 2 });
      const find = (id: string) => models.SavedJob.findOne({ link: `https://x.test/${TOKEN}/${id}` }).lean() as unknown as Promise<{ slug: string; snippet: string; fullText?: boolean }>;
      const saved = await find("long");
      expect(saved.fullText).toBe(true);
      expect(saved.snippet.length).toBeLessThanOrEqual(1500);
      expect(long.startsWith(saved.snippet)).toBe(true);
      expect(await readJobText(saved.slug)).toBe(long);
      // Nothing was left out of the short one: there's no more text to look for.
      expect((await find("short")).fullText).toBe(false);
      const short = (await find("short")).slug;
      expect(await readJobText(short)).toBeNull();
      // The address the post gives applicants, kept apart from the job.
      const contacts = () => JobContact.find({ slug: { $in: [saved.slug, short] } }).lean();
      expect(await contacts()).toMatchObject([{ slug: short, company: `${NAME} Text`, emails: [{ email: "jobs@acme.com", kind: "hiring" }] }]);
      expect(JSON.stringify(await find("short"))).not.toContain("emails");

      const closed = (daysAgo: number) => models.SavedJob.updateOne({ slug: saved.slug }, { $set: { featured: false, closedAt: new Date(Date.now() - daysAgo * DAY) } });
      await closed(3);
      await purgeClosedTexts();
      expect(await readJobText(saved.slug)).toBe(long);
      await closed(15);
      await purgeClosedTexts();
      expect(await readJobText(saved.slug)).toBeNull();
      expect((await find("long")).fullText).toBeUndefined();
      await models.SavedJob.updateOne({ slug: short }, { $set: { featured: false, closedAt: new Date(Date.now() - 15 * DAY) } });
      await purgeClosedTexts();
      expect(await contacts()).toEqual([]);
    } finally {
      await JobContact.deleteMany({ company: `${NAME} Text` });
      await models.SavedJob.deleteMany({ company: `${NAME} Text` });
      await models.TrackedJob.deleteMany({ company: c._id });
      await MonitoredCompany.deleteOne({ _id: c._id });
    }
  });

  it("fills in full descriptions recent jobs are missing, and stops when a board asks it to", async () => {
    const { MonitoredCompany } = await import("@/models/MonitoredCompany");
    const { fillMissingTexts } = await import("../texts");
    const { readJobText } = await import("@/lib/job-text");
    const make = (type: string, n: number) => MonitoredCompany.create({ name: `${NAME} ${type} ${n}`, careerPageUrl: `https://${type}${n}.test/${TOKEN}`, careerPageType: type, atsToken: `${TOKEN}${type}${n}` });
    const [board, slow, other] = await Promise.all([make("greenhouse", 1), make("workable", 2), make("workable", 3)]);
    const long = (n: string) => Array.from({ length: 60 }, (_, i) => `Job ${n}, paragraph ${i}, says what the work is like.`).join("\n\n");
    const companies = [board, slow, other].map((c) => c._id);
    const publish = async (c: typeof board, id: string, over: Record<string, unknown> = {}) => {
      const slug = `${c.careerPageType}-${id}-${RUN}`.toLowerCase();
      await models.SavedJob.create({ slug, title: id, company: c.name, link: `https://x.test/${c._id}/${id}`, source: "Test", featured: true, snippet: "", createdAt: new Date(Date.now() - DAY), ...over });
      await models.TrackedJob.create({ company: c._id, externalId: id, title: id, url: `https://x.test/${c._id}/${id}`, publication: "published", jobSlug: slug });
      return slug;
    };
    const find = (slug: string) => models.SavedJob.findOne({ slug }).lean() as unknown as Promise<{ snippet: string; fullText?: boolean; textTriedAt?: Date }>;
    try {
      const start = long("a").slice(0, 1400);
      const a = await publish(board, "a", { snippet: start });
      const b = await publish(board, "b");
      const gone = await publish(board, "gone");
      const old = await publish(board, "old", { createdAt: new Date(Date.now() - 9 * DAY) });
      const w = await publish(slow, "w");
      const w2 = await publish(other, "w2");
      const routes = {
        [`https://boards-api.greenhouse.io/v1/boards/${board.atsToken}/jobs?content=true`]: () => json({ jobs: [{ id: "a", content: long("a") }, { id: "b", content: "A short one. Ask jo@acme.com." }, { id: "old", content: long("old") }] }),
        [`https://apply.workable.com/api/v1/widget/accounts/${slow.atsToken}?details=true`]: () => new Response("slow down", { status: 429 }),
        [`https://apply.workable.com/api/v1/widget/accounts/${other.atsToken}?details=true`]: () => new Response("slow down", { status: 429 }),
      };
      const { deps, calls } = fakeDeps(routes);
      const r = await fillMissingTexts({ companies, deps, concurrency: 1 });
      expect(r).toMatchObject({ missing: 5, full: 1, whole: 1, unknown: 1, emails: 1 });
      expect(r.slugs.sort()).toEqual([a, b].sort());
      // The start that was there stays; the full text is in D1.
      expect(await find(a)).toMatchObject({ fullText: true, snippet: start });
      expect(await readJobText(a)).toBe(long("a"));
      expect(await find(b)).toMatchObject({ fullText: false, snippet: "A short one. Ask jo@acme.com." });
      expect((await find(gone)).textTriedAt).toBeInstanceOf(Date);
      expect((await find(old)).fullText).toBeUndefined();
      // Workable said to slow down: its other board isn't asked, and both jobs are first in line next time.
      expect(calls.filter((c) => c.url.includes("workable") && !c.url.endsWith("robots.txt"))).toHaveLength(1);
      for (const slug of [w, w2]) expect((await find(slug)).textTriedAt).toBeUndefined();

      // Next run: the job that couldn't be found isn't asked about again so soon.
      const next = fakeDeps({ [`https://apply.workable.com/api/v1/widget/accounts/${slow.atsToken}?details=true`]: () => json({ jobs: [{ shortcode: "w", description: long("w") }] }), [`https://apply.workable.com/api/v1/widget/accounts/${other.atsToken}?details=true`]: () => json({ jobs: [{ shortcode: "w2", description: long("w2") }] }) });
      expect(await fillMissingTexts({ companies, deps: next.deps })).toMatchObject({ missing: 2, full: 2 });
      expect((await find(w)).snippet.length).toBeGreaterThan(500);
      expect(await readJobText(w)).toBe(long("w"));

      // Older jobs, when asked for.
      const all = fakeDeps({ [`https://boards-api.greenhouse.io/v1/boards/${board.atsToken}/jobs/old`]: () => json({ content: long("old") }) });
      expect(await fillMissingTexts({ companies, days: 0, deps: all.deps })).toMatchObject({ missing: 1, full: 1 });
      expect(await readJobText(old)).toBe(long("old"));
    } finally {
      await (await import("@/models/JobContact")).JobContact.deleteMany({ company: { $in: [board, slow, other].map((c) => c.name) } });
      await models.SavedJob.deleteMany({ company: { $in: [board, slow, other].map((c) => c.name) } });
      await models.TrackedJob.deleteMany({ company: { $in: companies } });
      await MonitoredCompany.deleteMany({ _id: { $in: companies } });
    }
  });

  it("holds new jobs in the queue while publishing is off", async () => {
    const { setPublishing } = await import("../jobs");
    await setPublishing(false);
    listed = [...listed, gh(8, "Queued Role", "Boston, MA", 0)];
    expect(await check()).toMatchObject({ newJobs: 1, published: 0 });
    expect(await tracked(8)).toMatchObject({ publication: "queued" });
    await setPublishing(true);
    const { publishQueued } = await import("../jobs");
    const late = await publishQueued({ company: new mongoose.Types.ObjectId(companyId), limit: 10, logos: false, deadline: Date.now() - 1 });
    expect(late.published).toBe(0);
    expect(await tracked(8)).toMatchObject({ publication: "queued" });
    expect(await check()).toMatchObject({ published: 1 });
    expect(await saved(8)).toMatchObject({ featured: true, location: "Boston, MA" });
  });
});
