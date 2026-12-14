import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { getPaginatedFeaturedJobs, getFeaturedJobsCount, getJobFilterOptions, getCompanyLogos, type JobFilters } from "@/lib/data";
import { cleanSnippet } from "@/lib/utils";
import JobsFilter from "@/components/JobsFilter";
import FeaturedStudentsStrip from "@/components/FeaturedStudentsStrip";
import NewRoleToast from "@/components/NewRoleToast";

export const instant = false;

export const metadata: Metadata = {
  title: "SWE Internship & New Grad Jobs (Updated Daily) | Reblet",
  description:
    "Curated software engineering internships and new grad jobs in the USA & Canada. No spam, salary info included. Apply directly to top companies hiring right now.",
  openGraph: {
    title: "SWE Internship & New Grad Jobs (Updated Daily)",
    description:
      "Curated software engineering internships and new grad jobs. No spam, salary info included. Apply directly.",
    type: "website",
    url: "https://www.reblet.com/jobs",
    siteName: "Reblet",
  },
  alternates: {
    canonical: "https://www.reblet.com/jobs",
  },
};

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  // Browsing the job list needs an account; each job's own page (/jobs/[id]) stays public, so search engines still
  // list every job.
  await connection();
  if (!(await getViewer())) {
    const qs = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string")).toString();
    redirect(`/login?callbackUrl=${encodeURIComponent(`/jobs${qs ? `?${qs}` : ""}`)}`);
  }
  const pageSize = 10;
  const requestedPage = Math.max(1, parseInt(params.page || "1", 10) || 1);

  const filters: JobFilters = {};
  if (params.q) filters.search = params.q;
  if (params.location) filters.location = params.location;
  if (params.company) filters.company = params.company;
  if (params.type) filters.experienceType = params.type;
  if (params.remote === "true") filters.remote = true;
  if (params.date) {
    const d = parseInt(params.date, 10);
    if (d > 0) filters.dateDays = d;
  }

  const hasFilters = Object.keys(filters).length > 0;

  const [totalCount, logoMap, filterOptions] = await Promise.all([
    getFeaturedJobsCount(filters),
    getCompanyLogos(),
    getJobFilterOptions(),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  const jobs = await getPaginatedFeaturedJobs(currentPage, pageSize, filters);

  const serialized = jobs.map(
    (job: {
      slug: string;
      title: string;
      company: string;
      location: string;
      salary: string;
      snippet: string;
      link: string;
      experienceType?: string;
      createdAt?: string;
      source?: string;
      description?: string;
      applyUrl?: string;
    }) => {
      return {
        slug: job.slug,
        title: job.title,
        company: job.company,
        location: job.location || "",
        salary: job.salary || "",
        snippet: cleanSnippet(job.snippet).slice(0, 120),
        link: job.link || "",
        experienceType: job.experienceType || (job.title.toLowerCase().includes("intern") ? "Internship" : "Full-time"),
        createdAt: job.createdAt || "2024-01-01T00:00:00.000Z",
        source: job.source || "",
        description: job.description || "",
        applyUrl: job.applyUrl || "",
        logo: logoMap[job.company] || "",
      };
    }
  );

  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="mx-auto max-w-3xl lg:max-w-6xl flex flex-col min-h-screen">
        {currentPage === 1 && !hasFilters && <FeaturedStudentsStrip />}
        <JobsFilter
          jobs={serialized}
          locations={filterOptions.countries}
          companies={filterOptions.companies}
          experienceTypes={filterOptions.types}
          currentPage={currentPage}
          totalPages={totalPages}
          totalJobs={totalCount}
          hasFilters={hasFilters}
        />
      </div>
      <NewRoleToast />
    </main>
  );
}
