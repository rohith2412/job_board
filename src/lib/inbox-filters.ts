import { JOB_FIELDS, fieldName } from "@/lib/job-fields";
import type { Inbox } from "@/lib/hiring-inboxes";

// What someone chose on the hiring emails page: in its address (?field=healthcare&country=Germany&intern=1&industry=…),
// and in a cookie so they're asked once and get their choices back next time.
export type InboxFilters = { field: string; country: string; intern: boolean; industry: string };
export type InboxRow = Pick<Inbox, "email" | "kind" | "company" | "logo" | "industry"> & { open: number; jobs: { slug: string; title: string }[] };
export type Option = { value: string; name: string; count: number };

export const NO_FILTERS: InboxFilters = { field: "", country: "", intern: false, industry: "" };
export const CHOICES_COOKIE = "email_choices";
// What the address and the cookie say when someone wants everything: they've answered, so don't ask again.
const EVERYTHING = "all=1";
// How many of a company's jobs are named in its row; the rest are on its own page.
const JOBS_SHOWN = 3;

type Params = Record<string, string | string[] | undefined>;

// The choices in an address or cookie, or null when there are none in it.
export function parseInboxFilters(params: Params): InboxFilters | null {
  const one = (k: string) => (typeof params[k] === "string" ? params[k].slice(0, 80) : "");
  const f = { field: fieldName(one("field")) ? one("field") : "", country: one("country"), intern: one("intern") === "1", industry: one("industry") };
  return f.field || f.country || f.intern || f.industry || one("all") ? f : null;
}

export function inboxQuery(f: InboxFilters): string {
  const p = new URLSearchParams();
  if (f.field) p.set("field", f.field);
  if (f.country) p.set("country", f.country);
  if (f.intern) p.set("intern", "1");
  if (f.industry) p.set("industry", f.industry);
  return p.toString() || EVERYTHING;
}

// In the browser.
export function rememberInboxFilters(f: InboxFilters) {
  document.cookie = `${CHOICES_COOKIE}=${encodeURIComponent(inboxQuery(f))}; path=/; max-age=31536000; samesite=lax`;
}

const jobsFor = (i: Inbox, f: InboxFilters) =>
  f.field || f.country || f.intern ? i.jobs.filter((j) => (!f.field || j.field === f.field) && (!f.country || j.countries.includes(f.country)) && (!f.intern || j.intern)) : i.jobs;

// The companies with a job that is all of what was chosen, each showing those jobs only.
export function inboxRows(all: Inbox[], f: InboxFilters): InboxRow[] {
  const picky = Boolean(f.field || f.country || f.intern);
  return all.flatMap(({ email, kind, company, logo, industry, jobs: every }) => {
    if (f.industry && industry !== f.industry) return [];
    const jobs = jobsFor({ email, kind, company, logo, industry, jobs: every }, f);
    return picky && !jobs.length ? [] : [{ email, kind, company, logo, industry, open: jobs.length, jobs: jobs.slice(0, JOBS_SHOWN).map(({ slug, title }) => ({ slug, title })) }];
  });
}

// What the paywall gets: how many emails fit, and some companies' logos. No address and no company name in it.
export function inboxPreview(all: Inbox[], f: InboxFilters): { fits: number; logos: string[] } {
  const rows = inboxRows(all, f);
  return { fits: rows.length, logos: rows.flatMap((r) => r.logo || []).slice(0, 12) };
}

const THE = /^(United |Netherlands|Philippines|Czech Republic|Dominican Republic|Bahamas|Maldives)/;

// The paywall's line about what they chose, as people would say it: "Get 44 emails for software and IT jobs in the
// United States." Empty when they chose nothing or nothing fits.
export function choiceLine(f: InboxFilters, fits: number): string {
  if (!fits || !(f.field || f.country || f.intern || f.industry)) return "";
  const name = fieldName(f.field).replace("projects", "project");
  // Lower case in the middle of a sentence, except HR.
  const kind = /^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name;
  return [
    `Get ${fits.toLocaleString("en-US")} ${fits === 1 ? "email" : "emails"} for`, kind, f.intern ? "internships" : "jobs",
    f.industry && `at ${f.industry} companies`, f.country && `in ${THE.test(f.country) ? "the " : ""}${f.country}`,
  ].filter(Boolean).join(" ") + ".";
}

// What each menu offers, with how many emails it would leave given the other choices. The one chosen is always there.
export function inboxOptions(all: Inbox[], f: InboxFilters): { fields: Option[]; countries: Option[]; industries: Option[] } {
  const count = (chosen: string, without: InboxFilters, valuesOf: (i: Inbox) => string[], nameOf = (v: string) => v) => {
    const found = new Map<string, number>(chosen ? [[chosen, 0]] : []);
    for (const i of all) {
      if (without.industry && i.industry !== without.industry) continue;
      for (const v of new Set(valuesOf(i))) if (v) found.set(v, (found.get(v) ?? 0) + 1);
    }
    return [...found].map(([value, n]) => ({ value, name: nameOf(value), count: n })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  };
  const noField = { ...f, field: "" }, noCountry = { ...f, country: "" }, noIndustry = { ...f, industry: "" };
  return {
    fields: count(f.field, noField, (i) => jobsFor(i, noField).map((j) => j.field), fieldName),
    countries: count(f.country, noCountry, (i) => jobsFor(i, noCountry).flatMap((j) => j.countries)),
    industries: count(f.industry, noIndustry, (i) => (!(f.field || f.country || f.intern) || jobsFor(i, noIndustry).length ? [i.industry] : [])),
  };
}

// For the first questions, which count as you go: each email's kinds of job, with no address or company in it.
export type JobShape = [field: string, country: string, intern: 0 | 1];
export const inboxShapes = (all: Inbox[]): JobShape[][] =>
  all.map((i) => [...new Set(i.jobs.flatMap((j) => (j.countries.length ? j.countries : [""]).map((c) => `${j.field}|${c}|${j.intern ? 1 : 0}`)))].map((s) => { const [a, b, c] = s.split("|"); return [a, b, c === "1" ? 1 : 0]; }));
export const FIELD_ORDER = JOB_FIELDS.map(({ slug, name }) => ({ slug, name }));
