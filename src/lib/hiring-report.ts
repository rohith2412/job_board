// The hiring report: what the open jobs on Reblet say about who is hiring interns and new grads in the US and
// Canada right now. Everything comes from the job listings themselves (title, company, place, posted pay), so the
// numbers update as jobs open and close.
import { cacheLife } from "next/cache";
import { connectDB } from "./mongodb";
import { SavedJob } from "@/models/SavedJob";
import { getListRows } from "./data";
import { internCondition, JOB_LEVELS, levelOf, levelsCondition, type JobLevel } from "./job-levels";
import { parseJobLocation, regionCode, salaryCurrency } from "./job-location";
import { prettyLocation } from "./place-names";

// What the report is counted from. The database counts all jobs itself and sends only the early-career ones whole:
// it sends about 100 KB a second, so sending every job's details took longer than a build waits for a page.
export type ReportCounts = {
  companies: number;
  newThisWeek: number;
  withPay: number;
  byLevel: HiringReport["byLevel"];
  // Every location the open jobs name, and how many jobs name it.
  locations: { label: string; jobs: number }[];
};

// An internship or entry-level job.
export type ReportJob = { title: string; company: string; location?: string; salary?: string; experienceType?: string };

export type Ranked = { name: string; count: number };
export type PayStat = { median: number; low: number; high: number; count: number } | null;

export type HiringReport = {
  asOf: string;
  openRoles: number;
  companies: number;
  newThisWeek: number;
  withPay: number;
  remote: number;
  byLevel: Record<JobLevel | "Internship", number>;
  byCountry: { us: number; canada: number };
  internCompanies: Ranked[];
  entryCompanies: Ranked[];
  internCities: Ranked[];
  allCities: Ranked[];
  internPay: { usd: PayStat; cad: PayStat };
  entryPay: { usd: PayStat; cad: PayStat };
};

const DAY = 86_400_000;

// Pay as one number per unit: the middle of a range ("$22.50 – $30.25 per hour" → 26.375 an hour,
// "$120K - $150K" → 135,000 a year). Null when the text gives no usable figure.
export function payOf(salary: string | undefined): { value: number; unit: "hour" | "year" } | null {
  if (!salary) return null;
  const nums = [...salary.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*([kK])?/g)]
    .map((m) => Number(m[1].replace(/,/g, "")) * (m[2] ? 1000 : 1))
    .filter((n) => n > 0);
  if (!nums.length) return null;
  const value = nums.length >= 2 ? (nums[0] + nums[1]) / 2 : nums[0];
  const hourly = /\/\s*h(ou)?r\b|per hour|an hour|hourly|\bhr\b/i.test(salary);
  const yearly = /year|yr|annual|annum/i.test(salary);
  if (/month|\/mo\b|week|\/wk\b/i.test(salary)) return null;
  const unit = hourly ? "hour" : yearly || value >= 1000 ? "year" : "hour";
  if (unit === "hour" && (value < 10 || value > 150)) return null;
  if (unit === "year" && (value < 25_000 || value > 600_000)) return null;
  return { value, unit };
}

function stat(values: number[]): PayStat {
  if (values.length < 5) return null;
  const s = [...values].sort((a, b) => a - b);
  const at = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  return { median: at(0.5), low: at(0.25), high: at(0.75), count: s.length };
}

function top(counts: Map<string, number>, n: number): Ranked[] {
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));
}

const bump = (m: Map<string, number>, key: string, by = 1) => m.set(key, (m.get(key) ?? 0) + by);

const placeOf = (location: string | undefined) => parseJobLocation(prettyLocation(location ?? ""));
// A place's cities, each once, as "City, ST".
const citiesOf = (place: ReturnType<typeof placeOf>) => new Set(place.places.filter((p) => p.locality).map((p) => [p.locality, regionCode(p.region)].filter(Boolean).join(", ")));

export function buildReport({ locations, ...counts }: ReportCounts, earlyCareer: ReportJob[], now = new Date()): HiringReport {
  const internCo = new Map<string, number>(), entryCo = new Map<string, number>();
  const internCity = new Map<string, number>(), allCity = new Map<string, number>();
  const pay = { intern: { USD: [] as number[], CAD: [] as number[] }, entry: { USD: [] as number[], CAD: [] as number[] } };
  let openRoles = 0, remote = 0, us = 0, canada = 0;

  for (const { label, jobs } of locations) {
    openRoles += jobs;
    const place = placeOf(label);
    if (place.remote) remote += jobs;
    const countries = new Set([...place.places.map((p) => p.country), ...place.remoteCountries, ...place.countries]);
    if (countries.has("US")) us += jobs;
    if (countries.has("CA")) canada += jobs;
    for (const city of citiesOf(place)) bump(allCity, city, jobs);
  }

  for (const job of earlyCareer) {
    const level = levelOf(job.title, job.experienceType);
    const place = placeOf(job.location);
    if (level === "Internship") {
      bump(internCo, job.company);
      for (const city of citiesOf(place)) bump(internCity, city);
    }
    if (level === "Entry level") bump(entryCo, job.company);

    const p = payOf(job.salary);
    if (p && (level === "Internship" || level === "Entry level")) {
      // The report compares US and Canadian pay; pay in other currencies isn't mixed in.
      const currency = salaryCurrency(job.salary ?? "", place);
      if (currency !== "USD" && currency !== "CAD") continue;
      if (level === "Internship" && p.unit === "hour") pay.intern[currency].push(p.value);
      if (level === "Entry level" && p.unit === "year") pay.entry[currency].push(p.value);
    }
  }

  return {
    asOf: now.toISOString(),
    openRoles,
    ...counts,
    remote,
    byCountry: { us, canada },
    internCompanies: top(internCo, 15),
    entryCompanies: top(entryCo, 15),
    internCities: top(internCity, 10),
    allCities: top(allCity, 15),
    internPay: { usd: stat(pay.intern.USD), cad: stat(pay.intern.CAD) },
    entryPay: { usd: stat(pay.entry.USD), cad: stat(pay.entry.CAD) },
  };
}

// The report for every open job, refreshed every few hours.
export async function getHiringReport(): Promise<HiringReport> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const open = (condition: Record<string, unknown> | null = {}) => SavedJob.countDocuments({ featured: true, ...condition });
  const [locations, companies, newThisWeek, withPay, interns, levels, earlyCareer] = await Promise.all([
    getListRows(),
    SavedJob.aggregate<{ n: number }>([{ $match: { featured: true, company: { $nin: ["", null] } } }, { $group: { _id: "$company" } }, { $count: "n" }]),
    open({ createdAt: { $gte: new Date(Date.now() - 7 * DAY) } }),
    open({ salary: { $nin: ["", null] } }),
    open(internCondition),
    Promise.all(JOB_LEVELS.map((level) => open(levelsCondition([level])))),
    SavedJob.find({ featured: true, $or: [internCondition, levelsCondition(["Entry level"])!] })
      .select("title company location salary experienceType -_id")
      .lean() as unknown as Promise<ReportJob[]>,
  ]);
  const byLevel = { Internship: interns, ...Object.fromEntries(JOB_LEVELS.map((level, i) => [level, levels[i]])) } as HiringReport["byLevel"];
  return buildReport({ companies: companies[0]?.n ?? 0, newThisWeek, withPay, byLevel, locations }, earlyCareer);
}
