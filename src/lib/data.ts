import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "./mongodb";
import { SavedJob } from "@/models/SavedJob";
import { Company } from "@/models/Company";
import { CompanyLogo } from "@/models/CompanyLogo";
import { COMPANY_LOGOS_TAG } from "@/lib/company-logos";
import { jobCountries, locationSearchTerms } from "@/lib/job-location";

export interface JobFilters {
  search?: string;
  location?: string;
  company?: string;
  experienceType?: string;
  remote?: boolean;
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

  if (filters.location) {
    if (filters.location.startsWith("^")) {
      query.location = { $regex: filters.location, $options: "i" };
    } else if (byCountry?.has(filters.location)) {
      query.location = { $in: byCountry.get(filters.location) };
    } else {
      query.location = filters.location;
    }
  } else if (filters.remote) {
    query.location = { $regex: /remote/i };
  }

  if (filters.company) {
    query.company = filters.company;
  }

  if (filters.experienceType) {
    query.experienceType = filters.experienceType;
  }

  if (filters.dateDays) {
    const cutoff = new Date(Date.now() - filters.dateDays * 24 * 60 * 60 * 1000);
    query.createdAt = { $gte: cutoff };
  }

  return query;
}

export async function getJobBySlug(slug: string) {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const job = await SavedJob.findOne({ slug, featured: true }).lean();
  if (!job) return null;
  return JSON.parse(JSON.stringify(job));
}

// Every published job, without the long fields (full description etc.): only what lists, counts and the sitemap
// need. With thousands of jobs, loading full descriptions made this too slow and too large to cache.
export async function getAllFeaturedJobs() {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const jobs = await SavedJob.find({ featured: true })
    .select("slug title company location snippet salary experienceType createdAt updatedAt")
    .sort({ company: 1, title: 1 })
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
    types: (types as string[]).filter(Boolean).sort(),
  }));
}

export async function getAdjacentJobs(slug: string) {
  "use cache";
  cacheLife("minutes");
  await connectDB();
  const allSlugs = await SavedJob.find({ featured: true })
    .sort({ createdAt: -1 })
    .select("slug title")
    .lean();
  const idx = allSlugs.findIndex((j) => j.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  const prev = idx > 0 ? { slug: allSlugs[idx - 1].slug, title: allSlugs[idx - 1].title } : null;
  const next = idx < allSlugs.length - 1 ? { slug: allSlugs[idx + 1].slug, title: allSlugs[idx + 1].title } : null;
  return JSON.parse(JSON.stringify({ prev, next }));
}

export type RelatedJob = { slug: string; title: string; company: string; location: string; salary: string; createdAt: string };

// Other roles to show beside a job: more from the same company first, then recent roles of the same kind.
export async function getRelatedJobs(slug: string, company: string, experienceType?: string): Promise<RelatedJob[]> {
  "use cache";
  cacheLife("minutes");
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
