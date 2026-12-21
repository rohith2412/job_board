import type { Types } from "mongoose";
import { TEXT_BATCH, jobTextEnabled, saveJobTexts } from "@/lib/job-text";
import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany, type CareerPageType } from "@/models/MonitoredCompany";
import { SavedJob } from "@/models/SavedJob";
import { TrackedJob, type ITrackedJob } from "@/models/TrackedJob";
import { saveContacts } from "./contacts";
import { READERS, type Reader } from "./extract/ats";
import { ReadFailure, makeIo, type Io } from "./extract/io";
import { defaultDeps, type Deps } from "./http";
import { snippetOf } from "./jobs";

// Full descriptions for recent jobs that lack one: published before full descriptions were kept, or when the job's
// board didn't answer. Each company's board is asked once for all its jobs where it can be; the text goes to D1 and
// the job is marked, exactly as when a job is published.

const DAY = 86_400_000;
// Only recent jobs, like the ones Reblet publishes.
const RECENT_DAYS = 7;
// A job whose text couldn't be found is asked about again after this long, for as long as it's recent.
const RETRY_MS = 12 * 3_600_000;
// From this many jobs, one request for the whole board beats asking about each. (Always on Workable, which refuses
// questions about single jobs after a few.)
const WHOLE_BOARD_FROM = 3;
// A board that fails this many times in a row is left for next time.
const MAX_FAILURES = 3;
// A start this short isn't the job's description but a leftover (an empty answer, a page's first line).
const TINY = 200;
// ...and one with HTML codes left in it ("&mdash;") was cleaned before they were understood.
const CODES = "&[A-Za-z][A-Za-z0-9]{1,9};";
// Systems that serve every company from one place: when one asks us to slow down, none of its boards is read again
// until the next run.
const SHARED: ReadonlySet<CareerPageType> = new Set<CareerPageType>(["greenhouse", "lever", "ashby", "workable", "smartrecruiters", "workday"]);
// How many workers may be on one system at once. Requests to a shared host are spaced out, so more workers there would
// only stand in its queue while boards elsewhere wait for one; career sites are read page by page, slowly.
const LANE = 3;
const laneOf = (type: CareerPageType) => (type === "workday" ? 1 : SHARED.has(type) || type === "sitemap" ? LANE : Infinity);
const toldToStop = (type: CareerPageType, err: unknown) =>
  err instanceof ReadFailure && SHARED.has(type) && (err.outcome === "rate_limited" || (type === "workday" && err.outcome === "blocked"));

// How long the start shown now is, and whether it has leftover codes; not the text itself, which adds up to megabytes.
type Job = { slug: string; company: string; start: number; codes: boolean };
type Tracked = Pick<ITrackedJob, "company" | "externalId" | "title" | "url" | "jobSlug" | "postedAt">;
type Company = { _id: Types.ObjectId; careerPageType: CareerPageType; atsToken: string };
export type FillCounts = { missing: number; full: number; whole: number; unknown: number; emails: number; slugs: string[] };

export async function fillMissingTexts(opts: { days?: number; limit?: number; deadline?: number; concurrency?: number; deps?: Deps; now?: Date; companies?: Types.ObjectId[]; onProgress?: (c: FillCounts) => void } = {}): Promise<FillCounts> {
  // days: how recent the jobs must be (0: any age).
  const { days = RECENT_DAYS, limit = 1_000, deadline = Infinity, concurrency = 8, deps = defaultDeps, now = new Date() } = opts;
  const counts: FillCounts = { missing: 0, full: 0, whole: 0, unknown: 0, emails: 0, slugs: [] };
  if (!jobTextEnabled() || Date.now() > deadline) return counts;
  await connectDB();

  const jobs = (await SavedJob.aggregate([
    {
      $match: {
        featured: true,
        ...(days ? { createdAt: { $gte: new Date(now.getTime() - days * DAY) } } : {}),
        fullText: { $exists: false },
        description: { $in: ["", null] },
        $or: [{ textTriedAt: null }, { textTriedAt: { $lt: new Date(now.getTime() - RETRY_MS) } }],
      },
    },
    { $sort: { createdAt: -1 } },
    { $limit: limit },
    { $set: { snippet: { $ifNull: ["$snippet", ""] } } },
    { $project: { _id: 0, slug: 1, company: 1, start: { $strLenCP: "$snippet" }, codes: { $regexMatch: { input: "$snippet", regex: CODES } } } },
  ])) as Job[];
  if (!jobs.length) return counts;
  const bySlug = new Map(jobs.map((j) => [j.slug, j]));
  const poorStart = (slug: string) => (bySlug.get(slug)?.start ?? 0) < TINY || Boolean(bySlug.get(slug)?.codes);
  const tracked = (await TrackedJob.find({
    publication: "published",
    jobSlug: { $in: [...bySlug.keys()] },
    ...(opts.companies ? { company: { $in: opts.companies } } : {}),
  })
    // Only what asking for a description takes: these are thousands of records on a small database.
    .select("company externalId title url jobSlug postedAt")
    .lean()) as unknown as Tracked[];
  const groups = new Map<string, Tracked[]>();
  for (const t of tracked) groups.set(String(t.company), [...(groups.get(String(t.company)) ?? []), t]);
  counts.missing = tracked.length;
  const companies = (await MonitoredCompany.find({ _id: { $in: [...groups.keys()] } }).select("careerPageType atsToken").lean()) as unknown as Company[];
  const queue = companies.filter((c) => READERS[c.careerPageType] && c.atsToken);

  let texts: { slug: string; text: string }[] = [];
  // Emails in the posts, saved together too.
  let posts: { slug: string; company: string; text: string }[] = [];
  const savePosts = async () => {
    const rows = posts;
    posts = [];
    counts.emails += await saveContacts(rows, now).catch(() => 0);
  };
  const saveTexts = async () => {
    const rows = texts;
    texts = [];
    await savePosts();
    const saved = new Set(await saveJobTexts(rows));
    if (!saved.size) return;
    await SavedJob.bulkWrite(
      rows
        .filter((r) => saved.has(r.slug))
        .map((r) => ({
          updateOne: {
            filter: { slug: r.slug },
            update: { $set: { fullText: true, ...(poorStart(r.slug) ? { snippet: snippetOf(r.text) } : {}) }, $unset: { textTriedAt: "" } },
          },
        }))
    );
    counts.full += saved.size;
    counts.slugs.push(...saved);
    opts.onProgress?.(counts);
  };
  const settle = async (t: Tracked, description: string) => {
    const slug = t.jobSlug!;
    const text = description.trim();
    const start = snippetOf(text);
    if (text.includes("@")) posts.push({ slug, company: bySlug.get(slug)?.company ?? "", text });
    if (!text) {
      counts.unknown++;
      await SavedJob.updateOne({ slug }, { $set: { textTriedAt: now } });
    } else if (start.length >= text.length) {
      // Short enough to be kept whole beside the job.
      counts.whole++;
      const longer = text.length > (bySlug.get(slug)?.start ?? 0);
      await SavedJob.updateOne({ slug }, { $set: { fullText: false, ...(longer ? { snippet: text } : {}) }, $unset: { textTriedAt: "" } });
      if (longer) counts.slugs.push(slug);
    } else {
      texts.push({ slug, text });
      if (texts.length >= TEXT_BATCH) await saveTexts();
    }
  };

  const stopped = new Set<CareerPageType>();
  async function fill(company: Company) {
    const type = company.careerPageType;
    const reader = READERS[type]!;
    const todo = groups.get(String(company._id))!;
    const io = makeIo(deps);
    const board = await wholeBoard(type, reader, company.atsToken, io, todo.length);
    const left: Tracked[] = [];
    for (const t of todo) {
      const text = board?.get(t.externalId);
      if (text || !reader.describe) await settle(t, text ?? "");
      else left.push(t);
    }
    let failures = 0;
    for (const t of left) {
      if (Date.now() > deadline || failures >= MAX_FAILURES || stopped.has(type)) return;
      try {
        const more = await reader.describe!({ externalId: t.externalId, title: t.title, url: t.url, locations: [], remote: false, department: "", employmentType: "", postedAt: t.postedAt ?? null, description: "", salary: "" }, company.atsToken, io);
        failures = 0;
        await settle(t, more.description ?? "");
      } catch (err) {
        if (toldToStop(type, err)) {
          stopped.add(type);
          return;
        }
        failures++;
        await settle(t, "");
      }
    }
  }

  const busy = new Map<CareerPageType, number>();
  // The next board whose system has room; none means the workers already there will get to the rest.
  const next = () => {
    const i = queue.findIndex((c) => !stopped.has(c.careerPageType) && (busy.get(c.careerPageType) ?? 0) < laneOf(c.careerPageType));
    return i < 0 ? undefined : queue.splice(i, 1)[0];
  };
  async function worker() {
    for (let c; Date.now() < deadline && (c = next()); ) {
      const type = c.careerPageType;
      busy.set(type, (busy.get(type) ?? 0) + 1);
      try {
        await fill(c);
      } catch (err) {
        if (toldToStop(c.careerPageType, err)) stopped.add(c.careerPageType);
        else for (const t of groups.get(String(c._id))!) await settle(t, "");
      } finally {
        busy.set(type, busy.get(type)! - 1);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  if (texts.length) await saveTexts();
  if (posts.length) await savePosts();
  return counts;
}

// The board's descriptions by job, when one request can bring them; null when the jobs are better asked one by one.
async function wholeBoard(type: CareerPageType, reader: Reader, token: string, io: Io, wanted: number): Promise<Map<string, string> | null> {
  const read = reader.describeAll && (wanted >= WHOLE_BOARD_FROM || type === "workable") ? reader.describeAll(token, io) : reader.describe ? null : reader.list(token, io).then((r) => r.jobs);
  if (!read) return null;
  try {
    return new Map((await read).map((j) => [j.externalId, j.description]));
  } catch (err) {
    // The list is the only way for this board; otherwise each job can still be asked for, unless we were told to stop.
    if (!reader.describe || toldToStop(type, err)) throw err;
    return null;
  }
}
