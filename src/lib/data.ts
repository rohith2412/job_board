import { cacheLife, cacheTag } from "next/cache";
import type { PipelineStage, Types } from "mongoose";
import { connectDB } from "./mongodb";
import { SavedJob } from "@/models/SavedJob";
import { Company } from "@/models/Company";
import { CompanyLogo } from "@/models/CompanyLogo";
import { COMPANY_LOGOS_TAG, companyLogoTag } from "@/lib/company-logos";
import { jobCountries, locationSearchTerms } from "@/lib/job-location";
import { splitMulti } from "@/lib/multi-filter";
import { levelsCondition } from "@/lib/job-levels";
import { buildPlaces, findPlace, LIST_ROLES, payRange, placeName, placesCondition, ROLE_BY_SLUG, roleCondition, type LabelRow, type ListFacts, type ListPlace, type PlaceInfo } from "@/lib/job-lists";
import type { PlaceName } from "@/lib/place-search";
import { readJobText } from "@/lib/job-text";
import { companyAbout } from "@/lib/company-about";
import { slugifyCompany } from "@/lib/utils";

export interface JobFilters {
  search?: string;
  location?: string;
  company?: string;
  experienceType?: string;
  // Seniority levels read from titles (joined with "|"), see job-levels.ts.
  level?: string;
  remote?: boolean;
  // Role words chosen from the suggestions (joined with "|"): a job matches if its title has any of them.
  roles?: string;
  // One of the list pages' roles and places, by address (lib/job-lists.ts).
  listRole?: string;
  listPlace?: string;
  // Only jobs that state their pay.
  withPay?: boolean;
  dateDays?: number;
}

// Kept for every visitor and every running copy of the site ("use cache" alone is forgotten between visits on Vercel).
// Shown at once for a day; once it's 15 minutes old, the next visit has it worked out again in the background.
const SHARED_LIST = { stale: 300, revalidate: 900, expire: 86_400 };

// Every location of listed jobs that names this country.
const locationsIn = async (country: string) => (await getListRows()).filter((r) => jobCountries(r.label).includes(country)).map((r) => r.label);

// The condition for "in one of these places".
async function inPlaces(labels: string[]) {
  return placesCondition(labels, (await getListRows()).map((r) => r.label));
}

// ---- List pages (lib/job-lists.ts) ----

// Every location the open jobs name, how many jobs each has, and how many of those are in each role: what all the
// list pages, their links and the sitemap are counted from. The database sends about 90 KB a second, so it answers in
// as few bytes as it can (a letter per role), and one answer is shared by every running copy of the site for an hour.
const ROLE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export type ListRow = LabelRow & { roles: Record<string, number> };

export async function getListRows(): Promise<ListRow[]> {
  "use cache";
  cacheLife("hours");
  return (await readListRows()).map(([label, jobs, newest, letters]) => {
    const roles: Record<string, number> = {};
    for (const letter of letters) {
      const { slug } = LIST_ROLES[ROLE_LETTERS.indexOf(letter)];
      roles[slug] = (roles[slug] ?? 0) + 1;
    }
    return { label, jobs, newest, roles };
  });
}

// When a job went up on Reblet: its _id holds the moment it was saved. createdAt is the company's own posting date, often
// days earlier, and Bing and Google go by a page's real last change.
const ADDED = { $max: ["$createdAt", { $toDate: "$_id" }] };

async function readListRows(): Promise<[label: string, jobs: number, newest: string, letters: string][]> {
  "use cache: remote";
  cacheLife("hours");
  await connectDB();
  const intern = { $or: [{ $eq: ["$experienceType", "Internship"] }, { $regexMatch: { input: "$title", regex: "\\bintern(ship)?s?\\b|\\bco-?op\\b", options: "i" } }] };
  const letters = { $concat: LIST_ROLES.map((r, i) => ({ $cond: [{ $and: [{ $eq: ["$intern", Boolean(r.intern)] }, { $regexMatch: { input: "$title", regex: r.re, options: "i" } }] }, ROLE_LETTERS[i], ""] })) };
  // One short line per location, its name last. As ordinary fields the same rows are over twice the bytes.
  const rows = await SavedJob.aggregate<{ s: string }>([
    { $match: { featured: true } },
    { $project: { location: 1, createdAt: 1, title: 1, intern } },
    { $project: { location: 1, createdAt: 1, r: letters } },
    { $group: { _id: "$location", n: { $sum: 1 }, t: { $max: ADDED }, r: { $push: { $cond: [{ $eq: ["$r", ""] }, "$$REMOVE", "$r"] } } } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, s: { $concat: [{ $toString: "$n" }, " ", { $toString: { $toLong: "$t" } }, " ", { $reduce: { input: "$r", initialValue: "", in: { $concat: ["$$value", "$$this"] } } }, " ", { $ifNull: ["$_id", ""] }] } } },
  ]);
  return rows.map(({ s }) => {
    const [, jobs, newest, letters, label] = s.match(/^(\d+) (\d+) (\w*) ([\s\S]*)$/)!;
    return [label, Number(jobs), new Date(Number(newest)).toISOString(), letters];
  });
}

// Every place the open jobs name, with how many each has.
export async function getPlaces(): Promise<ListPlace[]> {
  "use cache";
  cacheLife("hours");
  return buildPlaces((await getListRows()).filter((r) => r.label));
}

// One place by its address, without its thousands of labels: what a place's own page needs.
export async function getPlace(slug: string): Promise<PlaceInfo | null> {
  "use cache: remote";
  cacheLife("hours");
  const place = findPlace(await getPlaces(), slug);
  if (!place) return null;
  const info: Partial<ListPlace> & PlaceInfo = { ...place };
  delete info.labels;
  return info;
}

// What the location box offers, most jobs first.
export async function getPlaceNames(): Promise<PlaceName[]> {
  "use cache";
  cacheLife("hours");
  return (await getPlaces()).map(placeName);
}

export type Count = { slug: string; jobs: number; newest: string };

function tally(rows: ListRow[]): Count[] {
  const counts = new Map<string, Count>();
  for (const row of rows) {
    for (const [slug, jobs] of Object.entries(row.roles)) {
      const c = counts.get(slug) ?? { slug, jobs: 0, newest: "" };
      counts.set(slug, { slug, jobs: c.jobs + jobs, newest: row.newest > c.newest ? row.newest : c.newest });
    }
  }
  return [...counts.values()].sort((a, b) => b.jobs - a.jobs);
}

// How many open jobs each role has, in one place or everywhere.
export async function getRoleCounts(place?: string): Promise<Count[]> {
  const rows = await getListRows();
  if (!place) return tally(rows);
  const labels = new Set(findPlace(await getPlaces(), place)?.labels);
  return tally(rows.filter((r) => labels.has(r.label)));
}

// Every role's count in every place (or one role's), most jobs first. Not in the US as a whole: that is nearly every
// job the role's own page lists already.
export async function getRolePlaceCounts(role?: string): Promise<(Count & { place: string })[]> {
  const byLabel = new Map((await getListRows()).map((r) => [r.label, r]));
  return (await getPlaces())
    .filter((p) => p.slug !== "united-states")
    .flatMap((p) => tally(p.labels.flatMap((l) => byLabel.get(l) ?? [])).map((c) => ({ ...c, place: p.slug })))
    .filter((c) => !role || c.slug === role)
    .sort((a, b) => b.jobs - a.jobs);
}

// What a list page says about its own jobs: who has the most, what they pay, how many are remote or new.
export async function getListFacts(filters: JobFilters, currency = "USD"): Promise<ListFacts> {
  "use cache: remote";
  cacheLife("hours");
  await connectDB();
  const query = await buildFilterQuery(filters);
  const [companies, paid, remote, newWeek] = await Promise.all([
    SavedJob.aggregate<{ top: { _id: string; jobs: number }[]; all: { n: number }[] }>([
      { $match: query },
      { $group: { _id: "$company", jobs: { $sum: 1 } } },
      { $facet: { top: [{ $sort: { jobs: -1, _id: 1 } }, { $limit: 12 }], all: [{ $count: "n" }] } },
    ]),
    // The newest 1,000 are plenty for a range.
    SavedJob.find({ $and: [query, { salary: { $nin: ["", null] } }] }).sort({ createdAt: -1 }).limit(1_000).select("salary -_id").lean() as unknown as Promise<{ salary: string }[]>,
    SavedJob.countDocuments({ $and: [query, { location: { $regex: /remote/i } }] }),
    SavedJob.countDocuments({ $and: [query, { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }] }),
  ]);
  return {
    companies: (companies[0]?.top ?? []).map((c) => ({ name: c._id, jobs: c.jobs })),
    companyCount: companies[0]?.all[0]?.n ?? 0,
    pay: payRange(paid.map((p) => p.salary), currency),
    remote,
    newWeek,
  };
}

async function buildFilterQuery(filters: JobFilters) {
  const query: any = { featured: true };

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const { patterns, country } = locationSearchTerms(filters.search);
    query.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { company: { $regex: escaped, $options: "i" } },
      { location: { $regex: escaped, $options: "i" } },
      ...patterns.map((p) => ({ location: { $regex: p, $options: "i" } })),
      ...(country ? [await inPlaces(await locationsIn(country))] : []),
    ];
  }

  // Several locations (and Remote) can be chosen together: a job matches if it is in any of them.
  const places: Record<string, unknown>[] = await Promise.all(
    splitMulti(filters.location).map(async (place) => {
      if (place.startsWith("^")) return { location: { $regex: place, $options: "i" } };
      const inCountry = await locationsIn(place);
      if (inCountry.length) return inPlaces(inCountry);
      // A city or state, however each company writes it. Anything else is a location exactly as written.
      const listed = (await getPlaces()).find((p) => placeName(p)[0] === place);
      return listed ? inPlaces(listed.labels) : { location: place };
    }),
  );
  if (filters.remote) places.push({ location: { $regex: /remote/i } });
  // Beside the search's own $or, never in its place.
  if (places.length) query.$and = [...(query.$and ?? []), places.length === 1 ? places[0] : { $or: places }];

  if (filters.listPlace) {
    const place = findPlace(await getPlaces(), filters.listPlace);
    query.$and = [...(query.$and ?? []), place ? await inPlaces(place.labels) : { _id: null }];
  }
  if (filters.listRole) {
    const role = ROLE_BY_SLUG.get(filters.listRole);
    query.$and = [...(query.$and ?? []), role ? roleCondition(role) : { _id: null }];
  }

  if (filters.company) {
    query.company = filters.company;
  }

  // Several levels can be chosen together.
  const levels = splitMulti(filters.experienceType);
  if (levels.length) query.experienceType = levels.length === 1 ? levels[0] : { $in: levels };

  const roles = splitMulti(filters.roles);
  if (roles.length) {
    // A role page's own role, by its address ("software-engineer"), or words to find in the title.
    const anyRole = roles.map((r) => ROLE_BY_SLUG.has(r) ? roleCondition(ROLE_BY_SLUG.get(r)!) : ({ title: { $regex: r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }));
    query.$and = [...(query.$and ?? []), { $or: anyRole }];
  }

  if (filters.withPay) {
    query.salary = { $nin: ["", null] };
  }

  const byLevel = levelsCondition(splitMulti(filters.level));
  if (byLevel) query.$and = [...(query.$and ?? []), byLevel];

  if (filters.dateDays) {
    const cutoff = new Date(Date.now() - filters.dateDays * 24 * 60 * 60 * 1000);
    query.createdAt = { $gte: cutoff };
  }

  return query;
}

// Kept until the job changes: publishing, closing or editing a job refreshes its page (revalidatePath), so a crawl
// never rebuilds a job page that hasn't changed. ("minutes" rebuilt and re-saved a page on nearly every crawl.)
export async function getJobBySlug(slug: string) {
  "use cache";
  cacheLife("max");
  await connectDB();
  const job = await SavedJob.findOne({ slug, featured: true }).lean();
  if (!job) return null;
  return JSON.parse(JSON.stringify(job));
}

// The full description (lib/job-text) of a job marked `fullText`, kept as long as the job itself. When D1 can't answer,
// or doesn't have it after all, the page shows the start of the description and asks again within the hour.
export async function getJobText(slug: string): Promise<string | null> {
  "use cache";
  try {
    const text = await readJobText(slug);
    if (!text) throw new Error(`none for ${slug}`);
    cacheLife("max");
    return text;
  } catch (err) {
    console.error("Full description not read:", (err as Error).message);
    cacheLife("hours");
    return null;
  }
}

// The build and the sitemap must not download every job: at thousands of jobs that is megabytes from the database,
// slow enough to fail deploys. These return only what each page needs.

// One row per company with published jobs: its name, how many and where.
export async function getCompanySummaries(): Promise<{ company: string; count: number; locations: string[]; newest?: string }[]> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const rows = await SavedJob.aggregate<{ _id: string; count: number; locations: string[]; newest?: Date }>([
    { $match: { featured: true } },
    { $group: { _id: "$company", count: { $sum: 1 }, locations: { $addToSet: "$location" }, newest: { $max: ADDED } } },
    { $sort: { _id: 1 } },
  ]);
  return rows
    .filter((r) => r._id)
    .map((r) => ({ company: r._id, count: r.count, locations: r.locations.filter(Boolean).sort().slice(0, 8), newest: r.newest?.toISOString() }));
}

// One company's published jobs, for its page, newest first. Without their text: hundreds of jobs' worth takes the
// database seconds to send, and the page shows none of it.
export async function getCompanyJobs(company: string) {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const jobs = await SavedJob.find({ featured: true, company })
    .select("-_id slug title company location salary experienceType createdAt")
    .sort({ createdAt: -1, _id: -1 })
    .lean();
  return JSON.parse(JSON.stringify(jobs));
}

// What the company says it does, from its newest job posts (lib/company-about.ts); null when none of them say.
export async function getCompanyAbout(company: string): Promise<string | null> {
  "use cache: remote";
  cacheLife("days");
  await connectDB();
  const jobs = (await SavedJob.find({ company }).sort({ createdAt: -1 }).limit(25).select("-_id snippet").lean()) as unknown as { snippet?: string }[];
  return companyAbout(company, jobs.map((j) => j.snippet ?? ""));
}

// Companies whose last open job closed within the last 30 days. Their pages stay up and say so, since the company is
// likely to post again: a page that comes and goes loses its place in search each time.
export type ClosedCompany = { company: string; closedAt: string; titles: string[] };
export async function getJustClosedCompanies(): Promise<ClosedCompany[]> {
  "use cache: remote";
  cacheLife("hours");
  await connectDB();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const rows = await SavedJob.aggregate<{ _id: string; closedAt: Date; titles: string[] }>([
    { $match: { featured: false, closedAt: { $gte: since } } },
    { $sort: { closedAt: -1 } },
    { $group: { _id: "$company", closedAt: { $max: "$closedAt" }, titles: { $push: "$title" } } },
    { $project: { closedAt: 1, titles: { $slice: ["$titles", 6] } } },
  ]);
  const open = new Set((await getCompanySummaries()).map((c) => slugifyCompany(c.company)));
  return rows.filter((r) => r._id && !open.has(slugifyCompany(r._id))).map((r) => ({ company: r._id, closedAt: r.closedAt.toISOString(), titles: r.titles }));
}

// The companies with the most open jobs in one role, one place, or both: shown as similar companies. One answer serves
// every company page that asks for the same role and place.
export async function getTopCompanies(listRole?: string, listPlace?: string): Promise<{ name: string; jobs: number }[]> {
  "use cache: remote";
  cacheLife("days");
  await connectDB();
  const query = await buildFilterQuery({ listRole, listPlace });
  const rows = await SavedJob.aggregate<{ _id: string; jobs: number }>([
    { $match: query },
    { $group: { _id: "$company", jobs: { $sum: 1 } } },
    { $sort: { jobs: -1, _id: 1 } },
    { $limit: 40 },
  ]);
  return rows.filter((r) => r._id).map((r) => ({ name: r._id, jobs: r.jobs }));
}

// Jobs per sitemap file (lib/sitemap.ts).
export const SITEMAP_CHUNK = 22_000;

export async function getSitemapJobCount() {
  "use cache";
  cacheLife("hours");
  await connectDB();
  return SavedJob.countDocuments({ featured: true });
}

// One sitemap file's published jobs, oldest first, so each file's contents stay put as new jobs arrive. Sorted by
// _id, which is always indexed: sorting by a field without an index makes MongoDB sort in memory, which fails past
// 32 MB. Not cached here (22,000 jobs is too big an entry); the sitemap's response is cached for an hour instead.
export async function getSitemapJobs(chunk: number): Promise<{ slug: string; added: string }[]> {
  await connectDB();
  const jobs = (await SavedJob.find({ featured: true })
    .sort({ _id: 1 })
    .skip(chunk * SITEMAP_CHUNK)
    .limit(SITEMAP_CHUNK)
    .select("slug createdAt")
    .lean()) as unknown as { _id: Types.ObjectId; slug: string; createdAt?: Date }[];
  return jobs.map((j) => ({ slug: j.slug, added: new Date(Math.max(j._id.getTimestamp().getTime(), j.createdAt ? new Date(j.createdAt).getTime() : 0)).toISOString() }));
}

// When the newest published job went up: the last change to the list pages and the sitemap's files.
export async function getLastJobAdded(): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const job = (await SavedJob.findOne({ featured: true }).sort({ _id: -1 }).hint({ _id: 1 }).select("_id").lean()) as unknown as { _id: Types.ObjectId } | null;
  return job?._id.getTimestamp().toISOString() ?? null;
}

// The newest published jobs' slugs: the job pages built ahead of time. The rest are built on their first visit.
export async function getNewestFeaturedSlugs(limit: number): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const jobs = await SavedJob.find({ featured: true }).select("slug").sort({ createdAt: -1 }).limit(limit).lean();
  return jobs.map((j) => String(j.slug));
}

// One company's logo, for its job pages. Tagged by company, so a new logo refreshes only that company's pages, not
// every job page on the site (which the all-companies list below would).
export async function getCompanyLogo(company: string): Promise<string> {
  "use cache";
  cacheLife("max");
  cacheTag(companyLogoTag(company));
  await connectDB();
  const [own, feed] = await Promise.all([
    Company.findOne({ name: company, logo: { $ne: "" } }).select("logo").lean() as Promise<{ logo?: string } | null>,
    CompanyLogo.findOne({ name: company }).select("logo").lean() as Promise<{ logo?: string } | null>,
  ]);
  return own?.logo || feed?.logo || "";
}

// The logos of the companies on one page of a list.
export async function getLogosFor(companies: string[]): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  cacheTag(COMPANY_LOGOS_TAG);
  await connectDB();
  const [own, feed] = (await Promise.all([
    Company.find({ name: { $in: companies }, logo: { $ne: "" } }).select("name logo -_id").lean(),
    CompanyLogo.find({ name: { $in: companies } }).select("name logo -_id").lean(),
  ])) as unknown as { name: string; logo: string }[][];
  return Object.fromEntries([...feed, ...own].map((c) => [c.name, c.logo]));
}

// Employer-uploaded logos win over the logos saved for feed companies.
export async function getCompanyLogos(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("hours");
  cacheTag(COMPANY_LOGOS_TAG);
  await connectDB();
  const [companies, feedLogos] = await Promise.all([
    Company.find({ logo: { $ne: "" } }).select("name logo").lean(),
    CompanyLogo.find({}).select("name logo").lean(),
  ]);
  const map: Record<string, string> = {};
  for (const c of [...feedLogos, ...companies]) {
    map[(c as any).name] = (c as any).logo;
  }
  return JSON.parse(JSON.stringify(map));
}

export async function getPaginatedFeaturedJobs(page: number, pageSize: number, filters: JobFilters = {}) {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const query = await buildFilterQuery(filters);
  const jobs = await SavedJob.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .select("-_id slug title company location salary link experienceType createdAt source applyUrl")
    .lean();
  return JSON.parse(JSON.stringify(jobs));
}

export type ListJob = { slug: string; title: string; company: string; location?: string; salary?: string; link?: string; experienceType?: string; createdAt?: string; source?: string; applyUrl?: string; logo: string };
export type JobList = { total: number; jobs: ListJob[] };
export const LIST_PAGE = 20;

// One page of a list, newest first, with its companies' logos, and how many jobs the whole list has.
async function readJobList(filters: JobFilters, page: number): Promise<JobList> {
  const [query] = await Promise.all([buildFilterQuery(filters), connectDB()]);
  const [total, jobs] = await Promise.all([
    SavedJob.countDocuments(query),
    SavedJob.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * LIST_PAGE)
      .limit(LIST_PAGE)
      .select("-_id slug title company location salary link experienceType createdAt source applyUrl")
      .lean(),
  ]);
  const rows = JSON.parse(JSON.stringify(jobs)) as Omit<ListJob, "logo">[];
  const logos = await getLogosFor([...new Set(rows.map((j) => j.company))].sort());
  return { total, jobs: rows.map((j) => ({ ...j, logo: logos[j.company] || "" })) };
}

async function sharedJobList(filters: JobFilters, page: number) {
  "use cache: remote";
  cacheLife(SHARED_LIST);
  return readJobList(filters, page);
}

// Words someone typed are rarely typed again, so those aren't worth sharing.
async function searchedJobList(filters: JobFilters, page: number) {
  "use cache";
  cacheLife("minutes");
  return readJobList(filters, page);
}

export const getJobList = (filters: JobFilters = {}, page = 1): Promise<JobList> => (filters.search ? searchedJobList : sharedJobList)(filters, page);

export type TrackerSort = "new" | "old" | "company" | "-company";

export type TrackerJob = {
  slug: string;
  // Every job in this row: one role posted in several cities is one row when grouped.
  slugs: string[];
  title: string;
  company: string;
  locations: string[];
  salary: string;
  experienceType: string;
  createdAt: string;
  link: string;
  closed: boolean;
  starred: boolean;
};

export type TrackerQuery = {
  // Only these jobs (a status view). Jobs that have closed since are included, so applications don't disappear.
  only?: string[];
  // Leave these jobs out ("Not applied"). Grouped, the whole row goes if any of its jobs is listed.
  except?: string[];
  hidden?: string[];
  starred?: string[];
  starredOnly?: boolean;
  // One row per role: the same title at the same company in several cities.
  group: boolean;
  sort: TrackerSort;
  page: number;
  pageSize: number;
};

// One page of the job tracker's sheet. Not cached: every person's view differs. Starred companies' roles keep
// their place in the order and carry `starred`; the Starred filter (`starredOnly`) narrows to them.
export async function getTrackerJobs(filters: JobFilters, opts: TrackerQuery): Promise<{ jobs: TrackerJob[]; total: number }> {
  await connectDB();
  const query = await buildFilterQuery(filters);
  if (opts.only) {
    delete query.featured;
    query.slug = { $in: opts.only };
  } else if (!opts.group && opts.except?.length) {
    query.slug = { $nin: opts.except };
  }
  const companyRules: Record<string, unknown>[] = [];
  if (opts.hidden?.length) companyRules.push({ company: { $nin: opts.hidden } });
  if (opts.starredOnly) companyRules.push({ company: { $in: opts.starred ?? [] } });
  if (companyRules.length) query.$and = [...(query.$and ?? []), ...companyRules];

  const pipeline: PipelineStage[] = [
    { $match: query },
    { $project: { _id: 0, slug: 1, title: 1, company: 1, location: 1, salary: 1, experienceType: 1, createdAt: 1, link: 1, featured: 1 } },
  ];
  if (opts.group) {
    pipeline.push(
      { $sort: { createdAt: -1, slug: 1 } },
      {
        $group: {
          _id: { c: "$company", t: "$title" },
          slug: { $first: "$slug" },
          slugs: { $push: "$slug" },
          locations: { $push: "$location" },
          title: { $first: "$title" },
          company: { $first: "$company" },
          salary: { $first: "$salary" },
          experienceType: { $first: "$experienceType" },
          createdAt: { $first: "$createdAt" },
          link: { $first: "$link" },
          featured: { $max: "$featured" },
        },
      },
    );
    if (!opts.only && opts.except?.length) pipeline.push({ $match: { slugs: { $nin: opts.except } } });
  } else {
    pipeline.push({ $addFields: { slugs: ["$slug"], locations: ["$location"] } });
  }

  const starred = opts.starred ?? [];
  pipeline.push({ $addFields: { starred: { $in: ["$company", starred] } } });
  const order: Record<string, 1 | -1> =
    opts.sort === "old" ? { createdAt: 1 } : opts.sort === "company" ? { company: 1, createdAt: -1 } : opts.sort === "-company" ? { company: -1, createdAt: -1 } : { createdAt: -1 };
  pipeline.push(
    { $sort: { ...order, slug: 1 } },
    { $facet: { rows: [{ $skip: (opts.page - 1) * opts.pageSize }, { $limit: opts.pageSize }], total: [{ $count: "n" }] } },
  );

  const [result] = await SavedJob.aggregate<{ rows: Record<string, any>[]; total: { n: number }[] }>(pipeline);
  const jobs = (result?.rows ?? []).map((j) => ({
    slug: String(j.slug),
    slugs: (j.slugs as string[]).map(String),
    title: j.title ?? "",
    company: j.company ?? "",
    locations: [...new Set((j.locations as string[]).filter(Boolean))],
    salary: j.salary ?? "",
    experienceType: j.experienceType || (String(j.title).toLowerCase().includes("intern") ? "Internship" : "Full-time"),
    createdAt: j.createdAt ? new Date(j.createdAt).toISOString() : "",
    link: j.link ?? "",
    closed: j.featured !== true,
    starred: Boolean(j.starred),
  }));
  return { jobs, total: result?.total[0]?.n ?? 0 };
}

// The same answer the list's first page shows, so a page's title and its list never ask twice.
export const getFeaturedJobsCount = async (filters: JobFilters = {}) => (await getJobList(filters)).total;

// What the filters beside a list offer: the kinds of job, and whole countries rather than every location, the ones
// with the most jobs first.
export async function getFilterChoices(): Promise<{ countries: string[]; types: string[] }> {
  "use cache: remote";
  cacheLife("hours");
  await connectDB();
  const [rows, types] = await Promise.all([getListRows(), SavedJob.distinct("experienceType", { featured: true }) as unknown as Promise<string[]>]);
  const jobs = new Map<string, number>();
  for (const { label, jobs: n } of rows) for (const country of jobCountries(label)) jobs.set(country, (jobs.get(country) ?? 0) + n);
  const countries = [...jobs].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
  return { countries, types: types.filter((t) => t && t !== "Co-op").sort() };
}

export async function getJobFilterOptions() {
  "use cache: remote";
  cacheLife("hours");
  await connectDB();
  const [locations, companies, types] = await Promise.all([
    SavedJob.distinct("location", { featured: true }),
    SavedJob.distinct("company", { featured: true }),
    SavedJob.distinct("experienceType", { featured: true }),
  ]);
  return JSON.parse(JSON.stringify({
    locations: (locations as string[]).filter((l) => l && !l.toLowerCase().includes("remote")).sort(),
    // What the Location filter offers: whole countries rather than every raw location string.
    countries: [...new Set((locations as string[]).flatMap(jobCountries))].sort(),
    companies: (companies as string[]).sort(),
    // Co-op isn't offered as a Level choice (those jobs still show under every other filter).
    types: (types as string[]).filter((t) => t && t !== "Co-op").sort(),
  }));
}

// The jobs posted just before and after this one (newest first), for the job page's previous/next links.
export async function getAdjacentJobs(slug: string) {
  "use cache";
  cacheLife("weeks");
  await connectDB();
  const job = await SavedJob.findOne({ slug, featured: true }).select("createdAt").lean();
  if (!job?.createdAt) return { prev: null, next: null };
  const at = job.createdAt;
  const [newer, older] = await Promise.all([
    SavedJob.findOne({ featured: true, createdAt: { $gt: at } }).sort({ createdAt: 1 }).select("slug title -_id").lean(),
    SavedJob.findOne({ featured: true, createdAt: { $lt: at } }).sort({ createdAt: -1 }).select("slug title -_id").lean(),
  ]);
  const pick = (j: { slug: string; title: string } | null) => (j ? { slug: j.slug, title: j.title } : null);
  return JSON.parse(JSON.stringify({ prev: pick(newer), next: pick(older) }));
}

export type RelatedJob = { slug: string; title: string; company: string; location: string; salary: string; createdAt: string };

// Other roles to show beside a job: more from the same company first, then recent roles of the same kind.
export async function getRelatedJobs(slug: string, company: string, experienceType?: string): Promise<RelatedJob[]> {
  "use cache";
  cacheLife("weeks");
  await connectDB();
  const fields = "slug title company location salary createdAt";
  const sameCompany = await SavedJob.find({ featured: true, company, slug: { $ne: slug } })
    .sort({ createdAt: -1 })
    .limit(4)
    .select(fields)
    .lean();
  const taken = [slug, ...sameCompany.map((j) => j.slug)];
  const more =
    sameCompany.length < 4
      ? await SavedJob.find({ featured: true, slug: { $nin: taken }, ...(experienceType ? { experienceType } : {}) })
          .sort({ createdAt: -1 })
          .limit(4 - sameCompany.length)
          .select(fields)
          .lean()
      : [];
  return JSON.parse(JSON.stringify([...sameCompany, ...more]));
}

export type RecruiterStats = { roles: number; companies: number; thisWeek: number; logos: { name: string; logo: string }[] };

// Real numbers for the employer page: live roles, how many companies they come from, what was added this
// week, and the logos of the companies with the most roles.
export async function getRecruiterStats(): Promise<RecruiterStats> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [byCompany, thisWeek, logos] = await Promise.all([
    SavedJob.aggregate<{ _id: string; n: number }>([
      { $match: { featured: true } },
      { $group: { _id: "$company", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
    ]),
    SavedJob.countDocuments({ featured: true, createdAt: { $gte: weekAgo } }),
    getCompanyLogos(),
  ]);
  return {
    roles: byCompany.reduce((sum, c) => sum + c.n, 0),
    companies: byCompany.length,
    thisWeek,
    logos: byCompany
      .filter((c) => c._id && c._id !== "Reblet" && logos[c._id])
      .slice(0, 20)
      .map((c) => ({ name: c._id, logo: logos[c._id] })),
  };
}
