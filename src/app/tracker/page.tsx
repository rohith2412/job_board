import type { Metadata } from "next";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { getCompanyLogos, getJobFilterOptions, getTrackerJobs, type JobFilters, type TrackerSort } from "@/lib/data";
import { getTrackerMarks, type TrackerMark } from "@/lib/tracker";
import { isTrackerStatus, TRACKER_STATUSES } from "@/lib/tracker-status";
import TrackerSheet from "@/components/tracker/TrackerSheet";
import JobsSignInWall from "@/components/JobsSignInWall";

export const instant = false;

export const metadata: Metadata = {
  title: "Job Tracker | Reblet",
  description: "Every open role in one sheet. Mark what you've applied to and follow each application to an offer.",
  // Personal to each person: kept out of search results.
  robots: { index: false, follow: false },
};

const PAGE_SIZE = 50;

// The time "Posted" is measured from, taken once per request so server and browser agree.
function requestTime() {
  return Date.now();
}
const SORTS: TrackerSort[] = ["new", "old", "company", "-company"];

export default async function TrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  await connection();
  const viewer = await getViewer();
  const signedIn = Boolean(viewer);

  // Signed out, the sheet shows its first page blurred under the sign-in card, with no filters.
  const filters: JobFilters = {};
  if (signedIn) {
    if (params.q) filters.search = params.q;
    if (params.roles) filters.roles = params.roles;
    if (params.type) filters.experienceType = params.type;
    if (params.location) filters.location = params.location;
    if (params.pay === "1") filters.withPay = true;
    const days = parseInt(params.date ?? "", 10);
    if (days > 0) filters.dateDays = days;
  }

  const marks: Record<string, TrackerMark> = viewer ? await getTrackerMarks(viewer.id) : {};
  const marked = Object.keys(marks).filter((slug) => marks[slug].status);
  const status = signedIn ? (params.status ?? "") : "";
  let only: string[] | undefined;
  let except: string[] | undefined;
  if (status === "none") except = marked;
  else if (status === "mine") only = marked;
  else if (status && isTrackerStatus(status)) only = marked.filter((slug) => marks[slug].status === status);

  const sort = SORTS.includes(params.sort as TrackerSort) ? (params.sort as TrackerSort) : "new";
  const page = signedIn ? Math.max(1, parseInt(params.page ?? "1", 10) || 1) : 1;

  const [{ jobs, total }, logos, options] = await Promise.all([
    getTrackerJobs(filters, { only, except, sort, page, pageSize: PAGE_SIZE }),
    getCompanyLogos(),
    getJobFilterOptions(),
  ]);

  const counts: Record<string, number> = { mine: marked.length };
  for (const s of TRACKER_STATUSES) counts[s.value] = marked.filter((slug) => marks[slug].status === s.value).length;

  const rows = jobs.map((job) => ({ ...job, logo: logos[job.company] || "" }));
  const rowMarks = Object.fromEntries(rows.filter((r) => marks[r.slug]).map((r) => [r.slug, marks[r.slug]]));
  const current = Object.fromEntries(Object.entries(params).filter(([, v]) => typeof v === "string")) as Record<string, string>;

  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="relative mx-auto max-w-7xl">
        <div className={signedIn ? "contents" : "pointer-events-none select-none blur-[5px]"} aria-hidden={!signedIn || undefined} inert={!signedIn || undefined}>
          <TrackerSheet
            rows={rows}
            total={total}
            page={page}
            pageSize={PAGE_SIZE}
            marks={rowMarks}
            counts={counts}
            params={current}
            countries={options.countries}
            levels={options.types}
            now={requestTime()}
          />
        </div>
        {!signedIn && <JobsSignInWall />}
      </div>
    </main>
  );
}
