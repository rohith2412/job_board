import type { JobFilters, TrackerQuery, TrackerSort } from "@/lib/data";
import type { TrackerMark, TrackerPrefsView } from "@/lib/tracker";
import { isTrackerStatus } from "@/lib/tracker-status";

const SORTS: TrackerSort[] = ["new", "old", "company", "-company"];

// Reads the tracker's address (filters, stage tab, sort, page) into a sheet query. Shared by the page and the CSV
// export, so a download holds exactly what's on screen (every page of it).
export function trackerView(
  params: Record<string, string | undefined>,
  marks: Record<string, TrackerMark>,
  prefs: TrackerPrefsView,
): { filters: JobFilters; query: Omit<TrackerQuery, "page" | "pageSize">; status: string } {
  const filters: JobFilters = {};
  if (params.q) filters.search = params.q;
  if (params.roles) filters.roles = params.roles;
  if (params.type) filters.experienceType = params.type;
  if (params.level) filters.level = params.level;
  if (params.location) filters.location = params.location;
  if (params.pay === "1") filters.withPay = true;
  const days = parseInt(params.date ?? "", 10);
  if (days > 0) filters.dateDays = days;

  const marked = Object.keys(marks).filter((slug) => marks[slug].status);
  const status = params.status ?? "";
  let only: string[] | undefined;
  let except: string[] | undefined;
  if (status === "none") except = marked;
  else if (status === "mine") only = marked;
  else if (status && isTrackerStatus(status)) only = marked.filter((slug) => marks[slug].status === status);

  return {
    filters,
    status,
    query: {
      only,
      except,
      hidden: prefs.hidden,
      starred: prefs.starred,
      starredOnly: params.starred === "1",
      group: params.split !== "1",
      sort: SORTS.includes(params.sort as TrackerSort) ? (params.sort as TrackerSort) : "new",
    },
  };
}
