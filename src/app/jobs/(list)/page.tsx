import type { Metadata } from "next";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { getViewer } from "@/lib/social";
import { getFeaturedJobsCount, getFilterChoices, getJobList, LIST_PAGE as pageSize, type JobFilters } from "@/lib/data";
import { ASKED, CLEARED, SAVED, jobsStarts, lastingChoices, shouldAsk, startQuery, type JobsStart } from "@/lib/jobs-start";
import { jsonLdString } from "@/lib/job-seo";
import { placeLinks, roleLinks } from "@/lib/list-links";
import LinkGrid from "@/components/LinkGrid";
import JobsFilter from "@/components/JobsFilter";
import FeaturedStudentsStrip from "@/components/FeaturedStudentsStrip";
import NewRoleToast from "@/components/NewRoleToast";
import { visitorPlace } from "@/lib/visitor";

export const instant = false;

const title = "Jobs Worldwide, Internships & New Grad Roles, Updated Daily";
const description =
  "Jobs, internships and new grad roles in every country and remote, from company career pages, updated daily. See pay and apply on the company's site.";

export const metadata: Metadata = {
  title: `${title} | Reblet`,
  description,
  openGraph: { title, description, type: "website", url: "https://www.reblet.com/jobs", siteName: "Reblet" },
  alternates: { canonical: "https://www.reblet.com/jobs" },
};

// Who the site is, for search engines: its name and logo in results.
const SITE_JSON_LD = [
  { "@context": "https://schema.org", "@type": "WebSite", name: "Reblet", alternateName: "reblet.com", url: "https://www.reblet.com/" },
  { "@context": "https://schema.org", "@type": "Organization", name: "Reblet", url: "https://www.reblet.com/", logo: "https://www.reblet.com/favicon.png" },
];

const currentFirst = (page: number, params: Record<string, string | undefined>) => page === 1 && !Object.keys(params).some((k) => k !== "all");

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  // Anyone can browse and filter the list; tapping Apply asks a signed-out visitor to sign in first.
  await connection();
  const viewer = await getViewer();
  const signedIn = Boolean(viewer);
  // Signed in: greet them by first name. Search engines are never signed in, so they always see "Jobs worldwide".
  const firstName = viewer?.name?.trim().split(/\s+/)[0];
  const requestedPage = Math.max(1, parseInt(params.page || "1", 10) || 1);

  const filters = filtersFrom(params);

  // Nothing chosen: start on the last 24 hours in the visitor's country, less whatever they've cleared before. Shown in
  // place rather than by a redirect, so /jobs stays the address search engines know.
  const jar = await cookies();
  const country = visitorPlace(await headers()).country || null;
  // The choices they last made come back too (a cookie the filters write as they change), signed in or not.
  const saved = lastingChoices(new URLSearchParams(jar.get(SAVED)?.value ?? ""));
  // A first visit: ask which field they're after (search engines are never asked; the box checks that in the browser).
  const askField = !signedIn && shouldAsk(params, jar.has(ASKED), saved);
  // The first start with a full page of jobs, or the last one. Nearly always the first, so the rest are only asked about
  // when it falls short, and then all together.
  const starts = jobsStarts(params, country, { date: jar.has(CLEARED.date), location: jar.has(CLEARED.location) }, saved);
  const fills = async (s: JobsStart) => (await getFeaturedJobsCount(filtersFrom(Object.fromEntries(new URLSearchParams(startQuery(s)))))) >= pageSize;
  let start: JobsStart = starts[0] ?? {};
  if (starts.length > 1 && !(await fills(start))) {
    const rest = starts.slice(1);
    const full = await Promise.all(rest.map(fills));
    start = rest[full.indexOf(true)] ?? rest[rest.length - 1];
  }
  const startQs = startQuery(start);
  Object.assign(filters, filtersFrom(Object.fromEntries(new URLSearchParams(startQs))));

  const hasFilters = Object.keys(filters).length > 0;

  const [asked, filterOptions, browse] = await Promise.all([
    getJobList(filters, requestedPage),
    getFilterChoices(),
    // The lists by role and place, under the first page: how search engines reach them, and people who'd rather browse.
    currentFirst(requestedPage, params) ? Promise.all([roleLinks(12), placeLinks(["city", "region"], 12)]) : null,
  ]);
  const totalCount = asked.total;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requestedPage, totalPages);

  // Past the end shows the last page.
  const { jobs } = currentPage === requestedPage ? asked : await getJobList(filters, currentPage);

  const serialized = jobs.map((job) => ({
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
    logo: job.logo,
  }));

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(SITE_JSON_LD) }} />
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
              askField={askField}
              heading={
                <div className="mb-5 flex-wrap items-baseline justify-between gap-x-6 sm:flex">
                  <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">{firstName ? `Welcome back, ${firstName}` : "Jobs worldwide"}</h1>
                  <p className="mt-1 text-sm text-gray-600 dark:text-zinc-400">{start.saved ? "Showing your picks. Change them anytime." : firstName ? "Jobs worldwide, straight from company career pages, updated daily." : "Straight from company career pages, updated daily."}</p>
                </div>
              }
            />
        </div>
        {browse && (
          <div className="flex flex-col gap-8 border-t border-gray-200 px-4 py-10 sm:px-6 dark:border-white/10">
            <LinkGrid title="Browse by role" links={browse[0]} more={{ href: "/jobs/roles", label: "All roles" }} />
            <LinkGrid title="Browse by place" links={browse[1]} more={{ href: "/jobs/in", label: "All places" }} />
          </div>
        )}
      </div>
      <NewRoleToast />
    </main>
  );
}

// The filters an address asks for. Used for the address itself and for the filters the page opens with on its own.
function filtersFrom(params: Record<string, string | undefined>): JobFilters {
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
  return filters;
}
