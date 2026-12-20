import { splitMulti } from "./multi-filter";

// How the jobs page opens. A visitor who hasn't chosen anything starts on jobs posted in the last 24 hours in their own
// country (United States or Canada; elsewhere no country is picked). Few companies post at weekends, so when that's less
// than a page it opens on the last 7 days instead. Whichever of the two they clear, a cookie
// remembers it, and it isn't filled in again on later visits.

export type JobsStart = { dateDays?: number; location?: string };

const COUNTRIES: Record<string, string> = { US: "United States", CA: "Canada" };

export const CLEARED = { date: "jobs_any_time", location: "jobs_any_place" } as const;

// Query keys that mean the visitor has chosen something. Others (an ad or newsletter tag) don't count.
const CHOICES = ["q", "location", "company", "type", "level", "remote", "pay", "roles", "date", "page", "all"];

// The starts to try, in order: the page opens on the first that fills a page, or on the last one if none does.
export function jobsStarts(params: Record<string, string | string[] | undefined>, country: string | null, cleared: { date: boolean; location: boolean }): JobsStart[] {
  if (CHOICES.some((k) => params[k])) return [];
  const name = cleared.location ? undefined : COUNTRIES[country?.toUpperCase() ?? ""];
  const location = name ? { location: name } : {};
  return [...(cleared.date ? [] : [{ dateDays: 1, ...location }, { dateDays: 7, ...location }]), location];
}

// The same start as a query, shown in the filters as if it had been picked.
export function startQuery(start: JobsStart) {
  const p = new URLSearchParams();
  if (start.dateDays) p.set("date", String(start.dateDays));
  if (start.location) p.set("location", start.location);
  return p.toString();
}

// Which of the two the visitor took away in going from one set of filters to the next.
export function clearedBetween(before: URLSearchParams, after: URLSearchParams): (keyof typeof CLEARED)[] {
  const left = splitMulti(after.get("location"));
  return [
    ...(before.has("date") && !after.has("date") ? ["date" as const] : []),
    ...(splitMulti(before.get("location")).some((l) => !left.includes(l)) ? ["location" as const] : []),
  ];
}

// In the browser: don't fill these in again.
export function rememberCleared(keys: (keyof typeof CLEARED)[]) {
  for (const k of keys) document.cookie = `${CLEARED[k]}=1; path=/; max-age=31536000; samesite=lax`;
}
