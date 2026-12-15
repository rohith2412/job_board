import { NextRequest } from "next/server";
import { getViewer } from "@/lib/social";
import { getTrackerJobs } from "@/lib/data";
import { getTrackerMarks, getTrackerPrefs } from "@/lib/tracker";
import { trackerView } from "@/lib/tracker-query";
import { trackerCsv } from "@/lib/tracker-csv";

const EXPORT_MAX = 5000;

// Downloads the tracker's current view (filters, stage tab, sort; every page, up to 5,000 rows) as a CSV file.
export async function GET(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return new Response("Sign in to export your tracker.", { status: 401 });

  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const [marks, prefs] = await Promise.all([getTrackerMarks(viewer.id), getTrackerPrefs(viewer.id)]);
  const { filters, query } = trackerView(params, marks, prefs);
  const { jobs } = await getTrackerJobs(filters, { ...query, page: 1, pageSize: EXPORT_MAX });

  return new Response(trackerCsv(jobs, marks), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reblet-job-tracker-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
