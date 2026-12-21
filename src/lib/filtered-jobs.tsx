import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPaginatedFeaturedJobs, getFeaturedJobsCount, getFilterChoices, getLogosFor, getListFacts, type JobFilters } from "@/lib/data";
import { listIntro, MIN_LIST_JOBS } from "@/lib/job-lists";
import { breadcrumbJsonLd, clipWords, jsonLdString } from "@/lib/job-seo";
import { slugifyCompany } from "@/lib/utils";
import JobsFilter from "@/components/JobsFilter";
import LinkGrid, { type GridLink } from "@/components/LinkGrid";

type Search = Promise<Record<string, string | undefined>>;
const PAGE_SIZE = 20;
const pageOf = (params: Record<string, string | undefined>) => Math.max(1, parseInt(params.page || "1", 10) || 1);

// A list page's title, description and address for search engines. Each page of a list has its own address, so the
// jobs deeper in it are reached by links as well as by the sitemap; a search within a list isn't a page of its own.
export async function listMetadata({ path, title, description, total, searchParams, min = MIN_LIST_JOBS }: { path: string; title: string; description: string; total: number; searchParams: Search; min?: number }): Promise<Metadata> {
  const params = await searchParams;
  const page = pageOf(params);
  const url = `https://www.reblet.com${path}${page > 1 && !params.q ? `?page=${page}` : ""}`;
  const full = page > 1 ? `${title} – Page ${page}` : title;
  return {
    title: `${full} | Reblet`,
    description: clipWords(description, 158),
    openGraph: { title: full, description, type: "website", url, siteName: "Reblet" },
    alternates: { canonical: url },
    // Too few jobs to be worth a search result, until it has more.
    ...((total < min || params.q) && { robots: { index: false, follow: true } }),
  };
}

// A list of jobs under one heading: a role, a place, internships. `what` is how its first line names the jobs.
export async function FilteredJobsPage({
  filters,
  searchParams,
  path,
  heading,
  what,
  currency,
  crumbs = [],
  base,
  links = [],
}: {
  filters: JobFilters;
  searchParams: Search;
  path: string;
  heading: string;
  what: string;
  currency?: "USD" | "CAD";
  // The pages above this one, after Jobs.
  crumbs?: [name: string, path: string][];
  // The same list as /jobs filters, so narrowing it further there keeps what this page is about.
  base?: string;
  links?: { title: string; links: GridLink[] }[];
}) {
  const params = await searchParams;
  const requestedPage = pageOf(params);

  const mergedFilters: JobFilters = { ...filters };
  if (params.q) mergedFilters.search = params.q;

  const [totalCount, filterOptions, facts] = await Promise.all([
    getFeaturedJobsCount(mergedFilters),
    getFilterChoices(),
    getListFacts(filters, currency),
  ]);

  // No jobs, or past the last page: a real 404, not an empty page that search engines flag.
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  if (!facts.companyCount || requestedPage > totalPages) notFound();

  const jobs = await getPaginatedFeaturedJobs(requestedPage, PAGE_SIZE, mergedFilters);
  const logoMap = await getLogosFor([...new Set(jobs.map((j: { company: string }) => j.company))].sort() as string[]);

  const serialized = jobs.map(
    (job: {
      slug: string;
      title: string;
      company: string;
      location: string;
      salary: string;
      link: string;
      experienceType?: string;
      createdAt?: string;
      source?: string;
      applyUrl?: string;
    }) => {
      return {
        slug: job.slug,
        title: job.title,
        company: job.company,
        location: job.location || "",
        salary: job.salary || "",
        link: job.link || "",
        experienceType: job.experienceType || (job.title.toLowerCase().includes("intern") ? "Internship" : "Full-time"),
        createdAt: job.createdAt || "2024-01-01T00:00:00.000Z",
        source: job.source || "",
        applyUrl: job.applyUrl || "",
        logo: logoMap[job.company] || "",
      };
    }
  );

  const trail: [string, string][] = [["Jobs", "/jobs"], ...crumbs];
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([...trail, [heading, path]])) }} />
      <div className="mx-auto max-w-3xl lg:max-w-6xl flex flex-col min-h-screen">
        <div className="px-4 pt-6 sm:px-6 sm:pt-8">
          <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap gap-x-2 text-sm text-gray-500 dark:text-zinc-400">
            {trail.map(([name, href]) => (
              <span key={href} className="flex gap-x-2">
                <Link href={href} prefetch={false} className="hover:text-gray-900 hover:underline dark:hover:text-zinc-100">{name}</Link>
                <span aria-hidden className="text-gray-300 dark:text-zinc-600">/</span>
              </span>
            ))}
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight">
            {heading}
          </h1>
          {requestedPage === 1 && !params.q && (
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-600 sm:text-base dark:text-zinc-400">{listIntro(what, totalCount, facts)}</p>
          )}
        </div>
        <JobsFilter
          jobs={serialized}
          locations={filterOptions.countries}
          experienceTypes={filterOptions.types}
          currentPage={requestedPage}
          totalPages={totalPages}
          totalJobs={totalCount}
          hasFilters={true}
          base={base}
        />
        {requestedPage === 1 && (
          <div className="flex flex-col gap-8 border-t border-gray-200 px-4 py-10 sm:px-6 dark:border-white/10">
            {links.map((l) => <LinkGrid key={l.title} {...l} />)}
            {facts.companyCount > 1 && <LinkGrid title="Companies with the most openings here" links={facts.companies.map((c) => ({ href: `/companies/${slugifyCompany(c.name)}`, label: c.name, count: c.jobs }))} />}
          </div>
        )}
      </div>
    </main>
  );
}
