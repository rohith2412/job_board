import type { Metadata } from "next";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { getCompanyLogos, getJobFilterOptions, getTrackerJobs } from "@/lib/data";
import { getTrackerMarks, getTrackerPrefs, type TrackerMark, type TrackerPrefsView } from "@/lib/tracker";
import { trackerView } from "@/lib/tracker-query";
import { TRACKER_STATUSES } from "@/lib/tracker-status";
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

export default async function TrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  await connection();
  const viewer = await getViewer();
  const signedIn = Boolean(viewer);

  const [marks, prefs] = viewer
    ? await Promise.all([getTrackerMarks(viewer.id), getTrackerPrefs(viewer.id)])
    : [{} as Record<string, TrackerMark>, { hidden: [], starred: [] } as TrackerPrefsView];
  // Signed out, the sheet shows its first page blurred under the sign-in card, with no filters.
  const { filters, query } = trackerView(signedIn ? params : {}, marks, prefs);
  const page = signedIn ? Math.max(1, parseInt(params.page ?? "1", 10) || 1) : 1;

  const [{ jobs, total }, logos, options] = await Promise.all([
    getTrackerJobs(filters, { ...query, page, pageSize: PAGE_SIZE }),
    getCompanyLogos(),
    getJobFilterOptions(),
  ]);

  const marked = Object.keys(marks).filter((slug) => marks[slug].status);
  const counts: Record<string, number> = { mine: marked.length };
  for (const s of TRACKER_STATUSES) counts[s.value] = marked.filter((slug) => marks[slug].status === s.value).length;

  // A row of several cities is marked through whichever of its jobs the person marked, else its newest.
  const rows = jobs.map((job) => ({
    ...job,
    slug: job.slugs.find((s) => marks[s]?.status) ?? job.slugs.find((s) => marks[s]?.note) ?? job.slug,
    logo: logos[job.company] || "",
  }));
  const rowMarks = Object.fromEntries(
    rows.filter((r) => marks[r.slug]).map((r) => [r.slug, { status: marks[r.slug].status, note: marks[r.slug].note }]),
  );
  const current = Object.fromEntries(Object.entries(params).filter(([, v]) => typeof v === "string")) as Record<string, string>;

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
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
            prefs={prefs}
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
