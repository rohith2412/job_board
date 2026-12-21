import mongoose, { type Types } from "mongoose";
import { ensureMonitoredCompanyLogo } from "./identity";
import { refreshPath } from "@/lib/page-refresh";
import { TEXT_BATCH, deleteJobTexts, jobTextEnabled, saveJobTexts } from "@/lib/job-text";
import { slugify, uniqueSlug } from "@/lib/job-review";
import { connectDB } from "@/lib/mongodb";
import { MonitoredCompany, type CareerPageType, type IMonitoredCompany } from "@/models/MonitoredCompany";
import { SavedJob } from "@/models/SavedJob";
import { TrackedJob, type ITrackedJob } from "@/models/TrackedJob";
import { deleteContacts, saveContacts } from "./contacts";
import { READERS } from "./extract/ats";
import { makeIo } from "./extract/io";
import { experienceType, fingerprint, hasPlace, inRegion, locationLabel, roleKey, type ExtractedJob } from "./extract/normalize";
import { defaultDeps, type Deps } from "./http";

const DAY = 86_400_000;
// Only new jobs go on Reblet: posted in the last 7 days. A job with no posting date counts as new when it first
// appears on a page Reblet already reads; on a page read for the first time its age is unknown, so it's left off.
const NEW_DAYS = 7;
// Jobs outside the US and Canada were ignored before this day, so on pages already read then they appear "for the
// first time" though they may be old: undated ones there are left off like on a first read.
const WORLD_FROM = Date.UTC(2026, 11, 21);
// Job systems whose lists say when each job was first posted, a date that doesn't move. A job that is already too old
// there will never be news, so it isn't recorded at all: those records were most of the database. Elsewhere a list's
// date can be missing or change (a sitemap's is when the page was last edited), and the record is what keeps an old
// job from being read again or taken for a new one.
export const FIXED_DATES: ReadonlySet<CareerPageType> = new Set<CareerPageType>(["greenhouse", "lever", "ashby", "workable", "recruitee", "personio"]);
// Queued jobs not published within this long are dropped.
const QUEUE_DAYS = 14;
// No limit on how many: every new job on a monitored career page, in any country, is published, as fast as each run's
// time allows.
export const PUBLISH_PER_DAY = Number.POSITIVE_INFINITY;
// Per company per check; the run's deadline is the real bound. Leftovers are published by the next run.
export const PUBLISH_PER_CHECK = 500;

// When a job went up: the board's posting date, unless it is missing or in the future (then the moment Reblet read it).
export function listedAt(postedAt: Date | null | undefined, now: Date): Date {
  const t = postedAt ? new Date(postedAt).getTime() : NaN;
  return Number.isFinite(t) && t <= now.getTime() ? new Date(t) : now;
}

// ---- Settings ----

const PUBLISH_ID = "career-pages-publish";
function settings() {
  return mongoose.connection.collection<{ _id: string; enabled: boolean; updatedAt: Date }>("settings");
}

// Publishing new jobs from career pages is on unless the admin turned it off.
export async function getPublishing() {
  await connectDB();
  const doc = await settings().findOne({ _id: PUBLISH_ID });
  return { enabled: doc ? doc.enabled : true, perDay: PUBLISH_PER_DAY };
}

export async function setPublishing(enabled: boolean) {
  await connectDB();
  await settings().updateOne({ _id: PUBLISH_ID }, { $set: { enabled, updatedAt: new Date() } }, { upsert: true });
  return getPublishing();
}

// ---- Tracking ----

export type SyncCounts = { tracked: number; new: number; changed: number; reopened: number; closed: number; queued: number; suspicious: boolean };
const NO_CHANGE: SyncCounts = { tracked: 0, new: 0, changed: 0, reopened: 0, closed: 0, queued: 0, suspicious: false };

type Tracked = ITrackedJob & { _id: Types.ObjectId };

function fields(job: ExtractedJob) {
  return {
    title: job.title.slice(0, 300),
    url: job.url,
    locations: job.locations.slice(0, 20),
    remote: job.remote,
    department: job.department.slice(0, 200),
    employmentType: job.employmentType.slice(0, 100),
    salary: job.salary.slice(0, 200),
    roleKey: roleKey(job.title),
    fingerprint: fingerprint(job),
    ...(job.postedAt ? { postedAt: job.postedAt } : {}),
  };
}

// Whether a job just seen for the first time should go on Reblet.
function publishable(job: ExtractedJob, firstRead: boolean, now: number) {
  const posted = job.postedAt?.getTime();
  if (posted && posted < now - NEW_DAYS * DAY) return { ok: false, note: "posted long ago" };
  if (!posted && firstRead) return { ok: false, note: "listed before monitoring started" };
  return { ok: true, note: "" };
}

// Whether a tracked job speaks for a Reblet listing: one we published, or the same posting (by link) or another
// posting of the same role at this company. A same-titled job from another source isn't closed on our word.
function owns(job: Pick<Tracked, "publication" | "note">) {
  return job.publication === "published" || job.note === "same link" || job.note === "same role";
}

// Records what a read found: new jobs (queued for Reblet when they're news), changed ones, and ones gone from a
// complete read twice in a row, which are closed along with their Reblet listings. A read that suddenly finds far
// fewer jobs than before closes nothing: that's more likely a broken page than a hiring freeze.
export async function syncTrackedJobs(
  company: Pick<IMonitoredCompany, "jobsSyncedAt"> & Partial<Pick<IMonitoredCompany, "careerPageType" | "syncedJobCount" | "lastJobCount">> & { _id: Types.ObjectId },
  read: { jobs: ExtractedJob[] | null; complete: boolean },
  now = new Date()
): Promise<SyncCounts & { closedSlugs: string[] }> {
  await connectDB();
  if (!read.jobs) {
    await TrackedJob.updateMany({ company: company._id, closedAt: null }, { $set: { lastSeenAt: now } });
    return { ...NO_CHANGE, closedSlugs: [] };
  }
  const t = now.getTime();
  const synced = company.jobsSyncedAt?.getTime();
  const firstRead = (job: ExtractedJob) => !synced || (synced < WORLD_FROM && !inRegion(job));
  const listed = new Set(read.jobs.map((j) => j.externalId));
  const byId = new Map<string, ExtractedJob>();
  // Every job, in every country. Ones whose place isn't known yet (Workday's "3 Locations") are kept too; their own
  // page says where they are.
  for (const j of read.jobs) byId.set(j.externalId, j);

  const existing = (await TrackedJob.find({ company: company._id }).select("externalId fingerprint closedAt publication jobSlug note missedChecks").lean()) as unknown as Tracked[];
  const known = new Map(existing.map((e) => [e.externalId, e]));
  const counts: SyncCounts = { ...NO_CHANGE, tracked: byId.size };
  const ops: Parameters<typeof TrackedJob.bulkWrite>[0] = [];
  const reopenSlugs: string[] = [];

  for (const [id, job] of byId) {
    const seen = known.get(id);
    if (!seen) {
      const { ok, note } = publishable(job, firstRead(job), t);
      if (note === "posted long ago" && company.careerPageType && FIXED_DATES.has(company.careerPageType)) continue;
      counts.new++;
      if (ok) counts.queued++;
      ops.push({
        insertOne: {
          document: {
            company: company._id,
            externalId: id,
            ...fields(job),
            firstSeenAt: now,
            lastSeenAt: now,
            missedChecks: 0,
            publication: ok ? "queued" : "none",
            ...(ok ? { queuedAt: now, description: job.description.slice(0, 20_000) } : {}),
            note,
          },
        },
      });
      continue;
    }
    const set: Record<string, unknown> = { lastSeenAt: now, missedChecks: 0 };
    const unset: Record<string, ""> = {};
    if (seen.closedAt) {
      counts.reopened++;
      unset.closedAt = "";
      if (seen.jobSlug && owns(seen)) reopenSlugs.push(seen.jobSlug);
    }
    const f = fields(job);
    if (f.fingerprint !== seen.fingerprint) {
      counts.changed++;
      Object.assign(set, f, { changedAt: now });
    }
    ops.push({ updateOne: { filter: { _id: seen._id }, update: { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) } } });
  }

  // Jobs no longer listed.
  const open = existing.filter((e) => !e.closedAt);
  const gone = open.filter((e) => !listed.has(e.externalId));
  const stillListed = open.length - gone.length;
  // Old jobs aren't all recorded, so the size of the last believable read is compared too.
  const before = company.syncedJobCount ?? company.lastJobCount ?? 0;
  counts.suspicious =
    (Math.max(open.length, before) >= 5 && read.jobs.length === 0) ||
    (open.length >= 20 && stillListed < open.length * 0.3) ||
    (before >= 20 && byId.size < before * 0.3);
  const closing: Tracked[] = [];
  if (read.complete && !counts.suspicious) {
    for (const e of gone) {
      const missed = (e.missedChecks ?? 0) + 1;
      ops.push({ updateOne: { filter: { _id: e._id }, update: { $inc: { missedChecks: 1 }, ...(missed >= 2 ? { $set: { closedAt: now, description: "" } } : {}) } } });
    }
  }
  if (ops.length) await TrackedJob.bulkWrite(ops, { ordered: false });

  // Two misses in a row close a job (the count is read back after the update).
  if (read.complete && !counts.suspicious && gone.length) {
    const closed = (await TrackedJob.find({ _id: { $in: gone.map((g) => g._id) }, closedAt: now }).select("jobSlug publication note").lean()) as unknown as Tracked[];
    closing.push(...closed);
    counts.closed = closed.length;
  }

  // A Reblet job closes once no open posting of this company still points at it.
  const slugs = [...new Set(closing.filter((c) => c.jobSlug && owns(c)).map((c) => c.jobSlug!))];
  let closedSlugs: string[] = [];
  if (slugs.length) {
    const stillOpen = new Set(
      ((await TrackedJob.find({ company: company._id, jobSlug: { $in: slugs }, closedAt: null }).select("jobSlug").lean()) as unknown as Tracked[]).map((j) => j.jobSlug)
    );
    closedSlugs = slugs.filter((s) => !stillOpen.has(s));
    if (closedSlugs.length) await SavedJob.updateMany({ slug: { $in: closedSlugs }, featured: true }, { $set: { featured: false, closedAt: now } });
  }
  if (reopenSlugs.length) await SavedJob.updateMany({ slug: { $in: reopenSlugs }, closedAt: { $exists: true } }, { $set: { featured: true }, $unset: { closedAt: "" } });

  await MonitoredCompany.updateOne({ _id: company._id, jobsSyncedAt: null }, { $set: { jobsSyncedAt: now } });
  if (read.complete && !counts.suspicious && byId.size !== company.syncedJobCount) await MonitoredCompany.updateOne({ _id: company._id }, { $set: { syncedJobCount: byId.size } });
  return { ...counts, closedSlugs };
}

// ---- Publishing ----

const SOURCE_LABEL: Partial<Record<CareerPageType, string>> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  smartrecruiters: "SmartRecruiters",
  workday: "Workday",
  workable: "Workable",
  recruitee: "Recruitee",
  bamboohr: "BambooHR",
  personio: "Personio",
  sitemap: "Company career site",
};

// The start of a description, ending at a paragraph or sentence.
export function snippetOf(text: string, max = 1500) {
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(cut.lastIndexOf("\n\n"), cut.lastIndexOf(". ") + 1);
  return (end > max * 0.5 ? cut.slice(0, end) : cut).trim();
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

type PublishOptions = {
  // Only this company's queue.
  company?: Types.ObjectId;
  limit: number;
  deps?: Deps;
  now?: Date;
  // Fetch logos for newly published companies (off in tests).
  logos?: boolean;
  // Stop publishing at this time (ms since epoch); what's left stays queued for the next run.
  deadline?: number;
};

export type PublishCounts = { published: number; duplicates: number; skipped: number; slugs: string[]; leftToday: number; enabled: boolean };

// Puts queued jobs on Reblet, newest first: within the day's allowance, skipping any role that's already there
// (same link, the same role in another city, or the same company and title from another source). Descriptions are
// read from the job board only now, for the jobs that are published. No AI is involved.
export async function publishQueued(opts: PublishOptions): Promise<PublishCounts> {
  await connectDB();
  const now = opts.now ?? new Date();
  const deps = opts.deps ?? defaultDeps;
  const { enabled } = await getPublishing();
  const counts: PublishCounts = { published: 0, duplicates: 0, skipped: 0, slugs: [], leftToday: 0, enabled };
  // Tidy the queue: drop stale entries and release any a crashed run left claimed.
  await Promise.all([
    TrackedJob.updateMany({ publication: "queued", queuedAt: { $lt: new Date(now.getTime() - QUEUE_DAYS * DAY) } }, { $set: { publication: "expired", description: "" } }),
    TrackedJob.updateMany({ publication: "publishing", queuedAt: { $lt: new Date(now.getTime() - 15 * 60_000) } }, { $set: { publication: "queued" } }),
  ]);
  const today = await TrackedJob.countDocuments({ publishedAt: { $gte: new Date(now.getTime() - DAY) } });
  counts.leftToday = Math.max(0, PUBLISH_PER_DAY - today);
  if (!enabled) return counts;
  let budget = Math.min(opts.limit, counts.leftToday);
  if (budget <= 0) return counts;

  const queued = (await TrackedJob.find({ publication: "queued", closedAt: null, ...(opts.company ? { company: opts.company } : {}) })
    .sort({ postedAt: -1, queuedAt: -1 })
    .limit(budget * 3)
    .lean()) as unknown as Tracked[];
  const companies = new Map(
    ((await MonitoredCompany.find({ _id: { $in: [...new Set(queued.map((q) => String(q.company)))] } }).lean()) as unknown as (IMonitoredCompany & { _id: Types.ObjectId })[]).map((c) => [
      String(c._id),
      c,
    ])
  );
  const ios = new Map<string, ReturnType<typeof makeIo>>();
  const logoDone = new Set<string>();
  // Full descriptions, saved together every so often. A job whose text can't be saved keeps its start.
  let texts: { slug: string; text: string }[] = [];
  // Emails the posts give applicants, saved with them.
  let posts: { slug: string; company: string; text: string }[] = [];
  const saveTexts = async () => {
    await saveContacts(posts, now).catch((err) => console.error("Emails not saved:", (err as Error).message));
    posts = [];
    const saved = await saveJobTexts(texts);
    texts = [];
    if (saved.length) await SavedJob.updateMany({ slug: { $in: saved } }, { $set: { fullText: true } });
  };

  for (const q of queued) {
    if (budget <= 0 || (opts.deadline && Date.now() > opts.deadline)) break;
    const company = companies.get(String(q.company));
    if (!company) continue;
    // Claim it, so two runs never publish the same job.
    const claimed = await TrackedJob.updateOne({ _id: q._id, publication: "queued" }, { $set: { publication: "publishing", queuedAt: now } });
    if (!claimed.modifiedCount) continue;
    const settle = (set: Record<string, unknown>) => TrackedJob.updateOne({ _id: q._id }, { $set: { description: "", ...set } });

    const sameRole = (await TrackedJob.findOne({ company: q.company, roleKey: q.roleKey, publication: "published", closedAt: null, _id: { $ne: q._id } })
      .select("jobSlug")
      .lean()) as unknown as Tracked | null;
    if (sameRole?.jobSlug) {
      await settle({ publication: "duplicate", jobSlug: sameRole.jobSlug, note: "same role" });
      counts.duplicates++;
      continue;
    }
    const sameLink = (await SavedJob.findOne({ $or: [{ link: q.url }, { applyUrl: q.url }] }).select("slug").lean()) as { slug?: string } | null;
    if (sameLink?.slug) {
      await settle({ publication: "duplicate", jobSlug: sameLink.slug, note: "same link" });
      counts.duplicates++;
      continue;
    }
    const sameTitle = (await SavedJob.findOne({ company: company.name, featured: true, title: new RegExp(`^${escape(q.title)}$`, "i") })
      .select("slug")
      .lean()) as { slug?: string } | null;
    if (sameTitle?.slug) {
      await settle({ publication: "duplicate", jobSlug: sameTitle.slug, note: "same role from another source" });
      counts.duplicates++;
      continue;
    }

    // Read what the list left out: the description, and on some boards the places.
    const job: ExtractedJob = {
      externalId: q.externalId,
      title: q.title,
      url: q.url,
      locations: q.locations,
      remote: q.remote,
      department: q.department,
      employmentType: q.employmentType,
      postedAt: q.postedAt ?? null,
      description: q.description,
      salary: q.salary,
    };
    const reader = READERS[company.careerPageType];
    if (reader?.describe && company.atsToken && (!job.description || !job.locations.length)) {
      const key = String(company._id);
      if (!ios.has(key)) ios.set(key, makeIo(deps));
      const more = await reader.describe(job, company.atsToken, ios.get(key)!).catch(() => ({}));
      Object.assign(job, more);
    }
    // The page's own date can show a job is older than the list made it look (a sitemap's date is when the page changed).
    if (job.postedAt && job.postedAt.getTime() < now.getTime() - NEW_DAYS * DAY) {
      await settle({ publication: "none", note: "posted long ago", postedAt: job.postedAt });
      counts.skipped++;
      continue;
    }
    if (!hasPlace(job)) {
      await settle({ publication: "skipped", note: "place unknown", locations: job.locations });
      counts.skipped++;
      continue;
    }

    const location = locationLabel(job);
    const snippet = snippetOf(job.description);
    let slug = "";
    try {
      slug = await uniqueSlug(slugify(job.title, company.name));
      await SavedJob.create({
        slug,
        title: job.title,
        company: company.name,
        location,
        salary: job.salary,
        snippet,
        link: job.url,
        applyUrl: job.url,
        source: SOURCE_LABEL[company.careerPageType] ?? "Company career page",
        featured: true,
        // Nothing was cut off: there's no longer text to keep or look for.
        ...(snippet && snippet.length >= job.description.trim().length ? { fullText: false } : {}),
        experienceType: experienceType(job.employmentType, job.title),
        // Dated by the company's own posting, so "Posted", sorting and Google's job listings show when the job
        // really went up, not when Reblet first read it.
        createdAt: listedAt(job.postedAt, now),
      });
    } catch (err) {
      // Another run (or a feed) added the same link a moment ago.
      if ((err as { code?: number })?.code === 11000) {
        await settle({ publication: "duplicate", note: "same link" });
        counts.duplicates++;
      } else {
        await TrackedJob.updateOne({ _id: q._id }, { $set: { publication: "queued" } });
      }
      continue;
    }
    await settle({ publication: "published", publishedAt: now, jobSlug: slug, locations: job.locations });
    counts.published++;
    counts.slugs.push(slug);
    budget--;
    if (job.description.includes("@")) posts.push({ slug, company: company.name, text: job.description });
    if (jobTextEnabled() && snippet.length < job.description.trim().length) texts.push({ slug, text: job.description.trim() });
    if (texts.length >= TEXT_BATCH) await saveTexts();
    // The logo, from the company's website or, when that isn't known yet, from its job board page.
    if (opts.logos !== false && !logoDone.has(company.name)) {
      logoDone.add(company.name);
      await ensureMonitoredCompanyLogo(company, deps).catch(() => "");
    }
  }
  if (texts.length || posts.length) await saveTexts();
  counts.leftToday = Math.max(0, counts.leftToday - counts.published);
  return counts;
}

// Removes the full text of jobs closed a while ago: their pages are gone, and D1 has room for so many. (Kept at first,
// because a job sometimes comes back.)
const KEEP_CLOSED_TEXT_DAYS = 14;
export async function purgeClosedTexts(now = new Date(), limit = 2_000) {
  await connectDB();
  // The emails in those posts go too.
  const gone = new Date(now.getTime() - KEEP_CLOSED_TEXT_DAYS * DAY);
  const closed = await SavedJob.find({ featured: false, closedAt: { $lt: gone, $gte: new Date(gone.getTime() - 14 * DAY) } }).select("slug").lean();
  await deleteContacts(closed.map((j) => String((j as unknown as { slug: string }).slug)));
  if (!jobTextEnabled()) return 0;
  const old = (await SavedJob.find({ featured: false, fullText: true, closedAt: { $lt: gone } }).select("slug").limit(limit).lean()) as unknown as { slug: string }[];
  const slugs = old.map((j) => j.slug);
  if (!slugs.length || !(await deleteJobTexts(slugs))) return 0;
  await SavedJob.updateMany({ slug: { $in: slugs } }, { $unset: { fullText: "" } });
  return slugs.length;
}

// Refreshes the pages a run changed. Harmless outside a request (tests, scripts), where there's nothing to refresh.
export function refreshJobPages(slugs: string[]) {
  if (!slugs.length) return;
  for (const slug of slugs.slice(0, 1000)) refreshPath(`/jobs/${slug}`);
  refreshPath("/jobs");
  refreshPath("/");
}
