import { cacheLife } from "next/cache";
import { getLogoLook } from "@/lib/logo-look";
import type { SquareLogo } from "@/components/LogoSquare";
import { getCompanyLogos, getCompanySummaries, getFeaturedJobsCount, getPaginatedFeaturedJobs, getPlaces, getRecruiterStats, type JobFilters, type RecruiterStats } from "@/lib/data";
import { placePath, roleLinks, rolePath } from "@/lib/list-links";
import { prettyLocation } from "@/lib/place-names";
import { formatSalary } from "@/lib/utils";
import type { GridLink } from "@/components/LinkGrid";

export type HomeJob = { slug: string; title: string; company: string; location: string; pay: string; type: string };
export type HomeData = { stats: RecruiterStats; topLogos: SquareLogo[]; popular: GridLink[]; newest: HomeJob[]; roles: GridLink[]; countries: (GridLink & { code: string })[]; countryCount: number };

// The lists most people come for, each with the filter its own page uses, so the counts agree.
const POPULAR: { label: string; href: string; filters: JobFilters }[] = [
  { label: "Internships", href: "/jobs/internships", filters: { experienceType: "Internship" } },
  { label: "New grad", href: "/jobs/new-grad", filters: { level: "Entry level" } },
  { label: "Remote", href: "/jobs/remote", filters: { remote: true } },
  { label: "Software", href: rolePath("software-engineer"), filters: { listRole: "software-engineer" } },
  { label: "Sales", href: rolePath("sales"), filters: { listRole: "sales" } },
];

type Row = { slug: string; title: string; company: string; location?: string; salary?: string; experienceType?: string };

// One job per company, so a company that has just opened twenty roles doesn't fill the whole list.
export function onePerCompany<T extends { company: string }>(jobs: T[], limit: number): T[] {
  const seen = new Set<string>();
  return jobs.filter((j) => !seen.has(j.company) && seen.add(j.company)).slice(0, limit);
}

// Everything the landing page shows, worked out about once an hour: real counts and the newest open jobs.
export async function getHomeData(): Promise<HomeData> {
  "use cache";
  cacheLife("hours");
  const [stats, rows, places, roles, companies, logos, counts] = await Promise.all([getRecruiterStats(), getPaginatedFeaturedJobs(1, 60) as Promise<Row[]>, getPlaces(), roleLinks(10), getCompanySummaries(), getCompanyLogos(), Promise.all(POPULAR.map((p) => getFeaturedJobsCount(p.filters)))]);
  const newest = onePerCompany(rows, 6);
  const countries = places.filter((p) => p.kind === "country").sort((a, b) => b.jobs - a.jobs);
  // The companies with the most open jobs, of those with a logo. The square shows 25 and works through the rest.
  const looks = await Promise.all(
    companies
      .filter((c) => logos[c.company] && c.company !== "Reblet")
      .sort((a, b) => b.count - a.count)
      .slice(0, 64)
      .map(async (c) => ({ name: c.company, logo: logos[c.company], look: await getLogoLook(logos[c.company]) })),
  );
  const topLogos = looks.flatMap(({ look, ...c }) => (look ? [{ ...c, ...look }] : []));
  return {
    stats,
    topLogos,
    popular: POPULAR.map(({ label, href }, i) => ({ label, href, count: counts[i] })),
    newest: newest.map((j) => ({
      slug: j.slug,
      title: j.title,
      company: j.company,
      // Some companies write the map position after the place: "Philadelphia, PA 19149; 40.03; -75.06".
      location: j.location ? prettyLocation(j.location).replace(/;\s*-?\d+\.\d+.*$/, "") : "",
      pay: j.salary ? formatSalary(j.salary) : "",
      type: j.experienceType || "Full-time",
    })),
    roles,
    countries: countries.slice(0, 12).map((p) => ({ href: placePath(p.slug), label: p.name.replace(/^the /, ""), count: p.jobs, code: p.country })),
    countryCount: countries.length,
  };
}
