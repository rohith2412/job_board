import { cacheLife, cacheTag } from "next/cache";
import type { PipelineStage } from "mongoose";
import { connectDB } from "./mongodb";
import { SavedJob } from "@/models/SavedJob";
import { Company } from "@/models/Company";
import { CompanyLogo } from "@/models/CompanyLogo";
import { COMPANY_LOGOS_TAG, companyLogoTag } from "@/lib/company-logos";
import { jobCountries, locationSearchTerms } from "@/lib/job-location";
import { splitMulti } from "@/lib/multi-filter";
import { levelsCondition } from "@/lib/job-levels";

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
  // Only jobs that state their pay.
  withPay?: boolean;
  dateDays?: number;
}

// Every distinct location of listed jobs, grouped by the countries each one names.
async function locationsByCountry() {
  const locations = (await SavedJob.distinct("location", { featured: true })) as string[];
  const map = new Map<string, string[]>();
  for (const location of locations) {
    for (const country of jobCountries(location)) map.set(country, [...(map.get(country) ?? []), location]);
  }
  return map;
}

async function buildFilterQuery(filters: JobFilters) {
  const query: any = { featured: true };
  const byCountry = filters.location || filters.search ? await locationsByCountry() : null;

  if (filters.search) {
    const escaped = filters.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const { patterns, country } = locationSearchTerms(filters.search);
    query.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { company: { $regex: escaped, $options: "i" } },
      { location: { $regex: escaped, $options: "i" } },
      ...patterns.map((p) => ({ location: { $regex: p, $options: "i" } })),
      ...(country ? [{ location: { $in: byCountry?.get(country) ?? [] } }] : []),
    ];
  }

  // Several locations (and Remote) can be chosen together: a job matches if it is in any of them.
  const places: Record<string, unknown>[] = splitMulti(filters.location).map((place) =>
    place.startsWith("^")
      ? { location: { $regex: place, $options: "i" } }
      : byCountry?.has(place)
        ? { location: { $in: byCountry.get(place) } }
        : { location: place },
  );
  if (filters.remote) places.push({ location: { $regex: /remote/i } });
  if (places.length === 1) Object.assign(query, places[0]);
  else if (places.length > 1) query.$and = [...(query.$and ?? []), { $or: places }];

  if (filters.company) {
    query.company = filters.company;
  }

  // Several levels can be chosen together.
  const levels = splitMulti(filters.experienceType);
  if (levels.length) query.experienceType = levels.length === 1 ? levels[0] : { $in: levels };

  const roles = splitMulti(filters.roles);
  if (roles.length) {
    const anyRole = roles.map((r) => ({ title: { $regex: r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }));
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

// The build and the sitemap must not download every job: at thousands of jobs that is megabytes from the database,
// slow enough to fail deploys. These return only what each page needs.

// One row per company with published jobs: its name, how many and where.
export async function getCompanySummaries(): Promise<{ company: string; count: number; locations: string[] }[]> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const rows = await SavedJob.aggregate<{ _id: string; count: number; locations: string[] }>([
    { $match: { featured: true } },
    { $group: { _id: "$company", count: { $sum: 1 }, locations: { $addToSet: "$location" } } },
    { $sort: { _id: 1 } },
  ]);
  return rows
    .filter((r) => r._id)
    .map((r) => ({ company: r._id, count: r.count, locations: r.locations.filter(Boolean).sort().slice(0, 8) }));
}

// One company's published jobs, for its page.
export async function getCompanyJobs(company: string) {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const jobs = await SavedJob.find({ featured: true, company })
    .select("slug title company location salary snippet experienceType createdAt")
    .sort({ title: 1 })
    .lean();
  return JSON.parse(JSON.stringify(jobs));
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
export async function getSitemapJobs(chunk: number): Promise<{ slug: string; createdAt?: string }[]> {
  await connectDB();
  const jobs = await SavedJob.find({ featured: true })
    .sort({ _id: 1 })
    .skip(chunk * SITEMAP_CHUNK)
    .limit(SITEMAP_CHUNK)
    .select("slug createdAt -_id")
    .lean();
  return JSON.parse(JSON.stringify(jobs));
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
    .lean();
  return JSON.parse(JSON.stringify(jobs));
}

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

export async function getFeaturedJobsCount(filters: JobFilters = {}) {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const query = await buildFilterQuery(filters);
  return SavedJob.countDocuments(query);
}

export async function getJobFilterOptions() {
  "use cache";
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
