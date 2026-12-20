import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { getViewer } from "@/lib/social";
import { getPaginatedFeaturedJobs, getFeaturedJobsCount, getJobFilterOptions, getCompanyLogos, type JobFilters } from "@/lib/data";
import { CLEARED, jobsStarts, startQuery, type JobsStart } from "@/lib/jobs-start";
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
  // Anyone can browse and filter the list; tapping Apply asks a signed-out visitor to sign in first.
  await connection();
  const signedIn = Boolean(await getViewer());
  const pageSize = 20;
  const requestedPage = Math.max(1, parseInt(params.page || "1", 10) || 1);

  const filters: JobFilters = {};
  if (params.q) filters.search = params.q;
  if (params.location) filters.location = params.location;
  if (params.company) filters.company = params.company;
  if (params.type) filters.experienceType = params.type;
  if (params.level) filters.level = params.level;
  if (params.remote === "true") filters.remote = true;
  if (params.pay === "1") filters.withPay = true;
  if (params.roles) filters.roles = params.roles;
  if (params.date) {
    const d = parseInt(params.date, 10);
    if (d > 0) filters.dateDays = d;
  }

  // Nothing chosen: start on the last 24 hours in the visitor's country, less whatever they've cleared before. Shown in
  // place rather than by a redirect, so /jobs stays the address search engines know.
  const jar = await cookies();
  const country = (await headers()).get("x-vercel-ip-country");
  let start: JobsStart = {};
  for (const s of jobsStarts(params, country, { date: jar.has(CLEARED.date), location: jar.has(CLEARED.location) })) {
    start = s;
    if ((await getFeaturedJobsCount(s)) >= pageSize) break;
  }
  Object.assign(filters, start);

  const startQs = startQuery(start);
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

  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="mx-auto max-w-3xl lg:max-w-6xl flex flex-col min-h-screen">
        {currentPage === 1 && (startQs || !hasFilters) && <FeaturedStudentsStrip />}
        <div className="relative flex flex-1 flex-col">
          <JobsFilter
              jobs={serialized}
              locations={filterOptions.countries}
              experienceTypes={filterOptions.types}
              currentPage={currentPage}
              totalPages={totalPages}
              totalJobs={totalCount}
              hasFilters={hasFilters}
              signedIn={signedIn}
              startQs={startQs || undefined}
              heading={
                <div className="mb-5 flex-wrap items-baseline justify-between gap-x-6 sm:flex">
                  <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">Jobs in the USA &amp; Canada</h1>
                  <p className="mt-1 text-sm text-gray-600 dark:text-zinc-400">From company career pages, updated daily.</p>
                </div>
              }
            />
        </div>
      </div>
      <NewRoleToast />
    </main>
  );
}
