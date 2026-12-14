import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/social";
import { getPaginatedFeaturedJobs, getFeaturedJobsCount, getJobFilterOptions, getCompanyLogos, type JobFilters } from "@/lib/data";
import { cleanSnippet } from "@/lib/utils";
import JobsFilter from "@/components/JobsFilter";
import FeaturedStudentsStrip from "@/components/FeaturedStudentsStrip";
import NewRoleToast from "@/components/NewRoleToast";
import JobsSignInWall from "@/components/JobsSignInWall";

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

const DEFAULT_JOBS_URL = "/jobs?roles=Software%20Engineer&type=Internship";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  // Browsing the job list needs an account: signed out, the first page shows blurred under a sign-in panel. Each
  // job's own page (/jobs/[id]) stays public, so search engines still list every job.
  await connection();
  const signedIn = Boolean(await getViewer());
  // Opening Jobs with nothing chosen starts on software engineering internships, the list most visitors want.
  // "Clear all" (and removing the last filter) goes to /jobs?all=1, so the defaults don't come back.
  if (signedIn && Object.keys(params).length === 0) redirect(DEFAULT_JOBS_URL);
  const pageSize = 10;
  const requestedPage = signedIn ? Math.max(1, parseInt(params.page || "1", 10) || 1) : 1;

  const filters: JobFilters = {};
  if (signedIn) {
    if (params.q) filters.search = params.q;
    if (params.location) filters.location = params.location;
    if (params.company) filters.company = params.company;
    if (params.type) filters.experienceType = params.type;
    if (params.remote === "true") filters.remote = true;
    if (params.pay === "1") filters.withPay = true;
    if (params.roles) filters.roles = params.roles;
    if (params.date) {
      const d = parseInt(params.date, 10);
      if (d > 0) filters.dateDays = d;
    }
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
        <div className="relative flex flex-1 flex-col">
          <div className={signedIn ? "contents" : "pointer-events-none select-none blur-[5px]"} aria-hidden={!signedIn || undefined} inert={!signedIn || undefined}>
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
          {!signedIn && <JobsSignInWall />}
        </div>
      </div>
      <NewRoleToast />
    </main>
  );
}
