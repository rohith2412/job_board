// The Salaries page: what the open jobs say they pay, by level, role and company. Every figure comes from a job post,
// none from what employees report.
import { cacheLife, cacheTag } from "next/cache";
import { COMPANY_LOGOS_TAG } from "./company-logos";
import { getLogosFor, getPlaces } from "./data";
import { connectDB } from "./mongodb";
import { SavedJob } from "@/models/SavedJob";
import { JOB_LEVELS, levelOf, type JobLevel } from "./job-levels";
import { buildPlaces, placeName, roleCondition, roleJobs, ROLE_BY_SLUG, rolesOf, type ListPlace, type ListRole } from "./job-lists";
import { parseJobLocation, salaryCurrency } from "./job-location";
import { parsePay } from "./pay";
import { prettyLocation } from "./place-names";
import { PAY_CURRENCIES, PAY_LEVELS, payText, rangeText, type CompanyPay, type PayCurrency, type PayMarks, type PayRow, type PaySearch, type PayStat, type RoleSalaries, type Salaries, type TopJob } from "./salary-text";
import { ALSO } from "./place-search";
import { foldText, readSearch, wordPattern, wordTest } from "./salary-words";
import { slugifyCompany } from "./utils";

export type PaidJob = { slug: string; title: string; company: string; location?: string; salary?: string; experienceType?: string };

// Fewer jobs than this say little about what a role, a company or a level pays.
const MIN_GROUP = 5, MIN_ROLE = 5, MIN_COMPANY = 3;
const SHOWN = { companies: 25, top: 10, places: 20 };
// "$93,000–$988,000" is a typo, or says nothing.
const WIDEST = 3;

// Dollars and pesos of other countries: "MX$900K", "HK$40K", "₱1,600,000".
const OTHER_MONEY = /\b(?!(?:US|CA|C)\$)[A-Z]{1,3}\$|₱/;

type Priced = { job: PaidJob; level: JobLevel | "Internship"; currency: PayCurrency; min: number; max: number; value: number };

// One job's pay, if it can be compared: by the hour for internships, by the year for the rest.
export function priced(job: PaidJob): Priced | null {
  const pay = parsePay(job.salary);
  const level = levelOf(job.title, job.experienceType);
  if (!pay || pay.unit !== (level === "Internship" ? "HOUR" : "YEAR") || pay.max > pay.min * WIDEST || OTHER_MONEY.test(job.salary!)) return null;
  const currency = salaryCurrency(job.salary!, parseJobLocation(prettyLocation(job.location ?? ""))) as PayCurrency;
  if (!PAY_CURRENCIES.includes(currency)) return null;
  return { job, level, currency, min: pay.min, max: pay.max, value: (pay.min + pay.max) / 2 };
}

function stat(jobs: Priced[]): PayStat {
  const v = jobs.map((j) => j.value).sort((a, b) => a - b);
  const at = (q: number) => v[Math.floor((v.length - 1) * q)];
  return { low: at(0.25), mid: at(0.5), high: at(0.75), jobs: v.length };
}

function marks(jobs: Priced[]): PayMarks {
  const v = jobs.map((j) => j.value).sort((a, b) => a - b);
  return { ...stat(jobs), marks: Array.from({ length: 21 }, (_, i) => v[Math.round(((v.length - 1) * i) / 20)]) };
}

const companyOf = (p: Priced) => [{ name: p.job.company, slug: slugifyCompany(p.job.company) }];
const topJobs = (jobs: Priced[]): TopJob[] =>
  [...jobs]
    .sort((a, b) => b.value - a.value || a.job.title.localeCompare(b.job.title))
    .slice(0, SHOWN.top)
    .map(({ job, min, max }) => ({ slug: job.slug, title: job.title, company: job.company, location: prettyLocation(job.location ?? ""), min, max }));

// The jobs whose pay can be compared. The same job posted in ten cities is one job, unless each city counts.
function comparable(all: PaidJob[], eachPlace = false): Priced[] {
  const seen = new Set<string>();
  return all.flatMap((job) => {
    const key = `${job.company}|${job.title}|${job.salary}${eachPlace ? `|${job.location}` : ""}`.toLowerCase();
    const p = seen.has(key) ? null : priced(job);
    if (p) seen.add(key);
    return p ? [p] : [];
  });
}

function rank(jobs: Priced[], keysOf: (p: Priced) => { name: string; slug: string }[], min: number): PayRow[] {
  const by = new Map<string, { name: string; jobs: Priced[] }>();
  for (const p of jobs) {
    for (const { name, slug } of keysOf(p)) {
      if (!slug) continue;
      const row = by.get(slug) ?? { name, jobs: [] };
      row.jobs.push(p);
      by.set(slug, row);
    }
  }
  return [...by]
    .filter(([, r]) => r.jobs.length >= min)
    .map(([slug, r]) => ({ name: r.name, slug, ...stat(r.jobs) }))
    .sort((a, b) => b.mid - a.mid || b.jobs - a.jobs || a.name.localeCompare(b.name));
}

export function buildSalaries(all: PaidJob[], now = new Date()): Salaries {
  const jobs = comparable(all);

  const groups = Object.fromEntries(PAY_CURRENCIES.map((c) => [c, {}])) as Salaries["groups"];
  for (const currency of PAY_CURRENCIES) {
    for (const level of PAY_LEVELS) {
      const mine = jobs.filter((p) => p.currency === currency && (level === "All levels" ? p.level !== "Internship" : p.level === level));
      if (mine.length < MIN_GROUP) continue;
      groups[currency][level] = {
        ...stat(mine),
        roles: rank(mine, (p) => rolesOf(p.job.title, p.job.experienceType), MIN_ROLE),
        companies: rank(mine, companyOf, MIN_COMPANY).slice(0, SHOWN.companies),
        top: topJobs(mine),
      };
    }
  }
  const roles = new Map(PAY_CURRENCIES.flatMap((c) => (["All levels", "Internship"] as const).flatMap((l) => groups[c][l]?.roles ?? [])).map((r) => [r.slug, r.name]));
  const byCompany = Map.groupBy(all, (j) => j.company);
  return {
    asOf: now.toISOString(),
    jobs: jobs.length,
    companies: countCompanies(jobs),
    groups,
    find: {
      roles: [...roles].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name)),
      companies: [...byCompany].flatMap(([name, own]) => (slugifyCompany(name) && companyPay(own) ? [{ name, slug: slugifyCompany(name) }] : [])).sort((a, b) => a.name.localeCompare(b.name)),
    },
  };
}

const countCompanies = (jobs: Priced[]) => new Set(jobs.map((p) => slugifyCompany(p.job.company))).size;

// What one company pays, or null when too few of its jobs say.
export function companyPay(all: PaidJob[]): CompanyPay | null {
  const jobs = comparable(all).filter((p) => p.level !== "Internship");
  const most = [...Map.groupBy(jobs, (p) => p.currency)].sort((a, b) => b[1].length - a[1].length)[0];
  if (!most || most[1].length < MIN_COMPANY) return null;
  const [currency, mine] = most;
  // A role with one job shows that job's own range.
  const roles = rank(mine, (p) => rolesOf(p.job.title, p.job.experienceType), 1).map((r) => {
    if (r.jobs > 1) return r;
    const only = mine.find((p) => rolesOf(p.job.title, p.job.experienceType).some((x) => x.slug === r.slug))!;
    return { ...r, low: only.min, high: only.max };
  });
  return { ...stat(mine), currency, roles };
}

// A job open in both Seattle and Toronto states one of the two currencies, and says nothing about pay in the other place.
const HOME: Partial<Record<PayCurrency, string>> = { USD: "US", CAD: "CA", GBP: "GB" };
const usesCurrency = (country: string, currency: PayCurrency) => (HOME[currency] ? country === HOME[currency] : !Object.values(HOME).includes(country));

// One role: its pay by level, place and company.
export function buildRoleSalaries(all: PaidJob[], role: ListRole, now = new Date()): RoleSalaries {
  return payOf(all.filter((j) => rolesOf(j.title, j.experienceType).some((r) => r.slug === role.slug)), MIN_ROLE, now);
}

// The pay of any set of jobs, in each currency with at least `min` of them. All by the hour, or all by the year.
function payOf(own: PaidJob[], min: number, now: Date): RoleSalaries {
  const jobs = comparable(own), everywhere = comparable(own, true);
  // The cities, states and countries each location label is in.
  const placesOf = new Map<string, { name: string; slug: string; country: string }[]>();
  for (const p of buildPlaces([...new Set(everywhere.map((j) => j.job.location ?? ""))].filter(Boolean).map((label) => ({ label, jobs: 1, newest: "" })))) {
    // All of the US or Canada is the page's own figure.
    if (p.kind === "country" && ["US", "CA"].includes(p.country)) continue;
    for (const label of p.labels) placesOf.set(label, [...(placesOf.get(label) ?? []), { name: p.name, slug: p.slug, country: p.country }]);
  }
  const groups: RoleSalaries["groups"] = {};
  for (const currency of PAY_CURRENCIES) {
    const mine = jobs.filter((p) => p.currency === currency);
    if (mine.length < min) continue;
    groups[currency] = {
      ...marks(mine),
      // Internships are in none of these.
      levels: JOB_LEVELS.flatMap((name) => {
        const at = mine.filter((p) => p.level === name);
        return at.length < MIN_GROUP ? [] : [{ name, ...marks(at) }];
      }),
      // The places with the most jobs, best paid first.
      places: rank(everywhere.filter((p) => p.currency === currency), (p) => (placesOf.get(p.job.location ?? "") ?? []).filter((x) => usesCurrency(x.country, currency)), MIN_GROUP)
        .sort((a, b) => b.jobs - a.jobs)
        .slice(0, SHOWN.places)
        .sort((a, b) => b.mid - a.mid || b.jobs - a.jobs),
      companies: rank(mine, companyOf, MIN_COMPANY).slice(0, SHOWN.companies),
      top: topJobs(mine),
    };
  }
  return { asOf: now.toISOString(), jobs: jobs.length, companies: countCompanies(jobs), groups };
}

// The place named in a search, the longest one if several fit ("new york" before "york"), and the words left over.
function placeIn(words: string[], places: ListPlace[]): { place: ListPlace; rest: string[] } | null {
  const byName = new Map<string, ListPlace>();
  const add = (name: string, p: ListPlace) => {
    if (name && !byName.has(name)) byName.set(name, p);
  };
  // Most jobs first, so a bare city name finds the best known one.
  for (const p of places) {
    const [name, code] = placeName(p);
    add(foldText(name), p);
    add(foldText(p.short), p);
    if (code) add(code.toLowerCase(), p);
  }
  const named = (text: string) => byName.get(ALSO[text] ? foldText(ALSO[text]) : text);
  for (let size = Math.min(4, words.length); size > 0; size--) {
    for (let i = words.length - size; i >= 0; i--) {
      const place = named(words.slice(i, i + size).join(" "));
      if (place) return { place, rest: [...words.slice(0, i), ...words.slice(i + size)] };
    }
  }
  return null;
}

// The pay of the jobs someone searched for. A word can be in the title or the company's name; "Boston" can be a place
// or part of Boston Dynamics, so both are tried and the one with more jobs wins.
export function searchPay(all: PaidJob[], text: string, places: ListPlace[], now = new Date()): PaySearch {
  const { words, level } = readSearch(text);
  if (!words.length && !level) return { place: null, hourly: false, ...payOf([], 1, now) };
  const levelled = level ? all.filter((j) => levelOf(j.title, j.experienceType) === level) : all;
  const having = (ws: string[]) => {
    const fits = wordTest(ws);
    return levelled.filter((j) => fits(`${j.title} ${j.company}`));
  };
  const remote = words.includes("remote");
  const at = remote ? null : placeIn(words, places);
  const labels = new Set(at?.place.labels);
  const there = remote ? having(words.filter((w) => w !== "remote")).filter((j) => /remote/i.test(j.location ?? "")) : at ? having(at.rest).filter((j) => labels.has(j.location ?? "")) : [];
  const plain = having(words);
  const useThere = there.length > plain.length;
  const found = useThere ? there : plain;
  const place = useThere ? (remote ? "Remote" : at!.place.name) : null;
  // Internships pay by the hour, so they are never mixed in: shown when asked for, or when they are all there is.
  const intern = (j: PaidJob) => levelOf(j.title, j.experienceType) === "Internship";
  const yearly = payOf(found.filter((j) => !intern(j)), 1, now);
  return yearly.jobs ? { place, hourly: false, ...yearly } : { place, hourly: found.some(intern), ...payOf(found.filter(intern), 1, now) };
}

// "Software Engineer jobs", "Data Science & AI Internships".
export const roleWords = (role: ListRole) => roleJobs(role).replace(/ Jobs$/, " jobs");

// The questions people search for, answered in the currency most of the role's jobs use.
export function roleQuestions(role: ListRole, s: RoleSalaries): { q: string; a: string }[] {
  const [currency, g] = (Object.entries(s.groups) as [PayCurrency, NonNullable<RoleSalaries["groups"][PayCurrency]>][]).sort((a, b) => b[1].jobs - a[1].jobs)[0] ?? [];
  if (!currency || !g) return [];
  const hourly = Boolean(role.intern), per = hourly ? "an hour" : "a year", what = roleWords(role);
  const pay = (v: number) => payText(v, currency, hourly);
  const best = (rows: PayRow[]) => rows.slice(0, 3).map((r) => `${r.name} (${pay(r.mid)})`).join(", ");
  const entry = g.levels.find((l) => l.name === "Entry level"), senior = g.levels.find((l) => l.name === "Senior");
  return [
    { q: `What do ${what} pay?`, a: `The middle of ${g.jobs} open jobs pays ${pay(g.mid)} ${per}. Half of them pay ${rangeText(g.low, g.high, currency, hourly)}.` },
    ...(entry ? [{ q: `What do entry-level ${what} pay?`, a: `The middle entry-level job pays ${pay(entry.mid)} ${per}${senior ? `, against ${pay(senior.mid)} for a senior one` : ""}.` }] : []),
    ...(g.companies.length > 1 ? [{ q: `Which companies pay the most for ${what}?`, a: `By the middle job: ${best(g.companies)}. Only companies with ${MIN_COMPANY} or more of these jobs are compared.` }] : []),
    { q: "Where do these figures come from?", a: "From the pay that companies state in their open job posts. They don't include bonuses or stock, and employees didn't report them." },
  ];
}

const PAID = { featured: true, salary: { $nin: ["", null] } };
const FIELDS = "slug title company location salary experienceType -_id";

// Worked out once a day: pay barely moves in a day, and it reads every job that states its pay. With the logos of the
// companies it lists, by name.
export async function getSalaries(): Promise<{ salaries: Salaries; logos: Record<string, string> }> {
  "use cache: remote";
  cacheLife("days");
  cacheTag(COMPANY_LOGOS_TAG);
  await connectDB();
  const jobs = (await SavedJob.find(PAID)
    .select(FIELDS)
    .sort({ createdAt: -1 })
    .lean()) as unknown as PaidJob[];
  const salaries = buildSalaries(jobs);
  const listed = Object.values(salaries.groups).flatMap((byLevel) => Object.values(byLevel).flatMap((g) => [...g.companies.map((c) => c.name), ...g.top.map((t) => t.company)]));
  return { salaries, logos: await getLogosFor([...new Set(listed)].sort()) };
}

// Every open job that states its pay and fits the search. Not stored: there is no end to what people type.
export async function findPay(text: string): Promise<{ salaries: PaySearch; logos: Record<string, string> }> {
  const { words } = readSearch(text);
  const places = await getPlaces();
  await connectDB();
  // The words no place could explain must be in the title or the company's name; the rest is decided by searchPay.
  const must = (placeIn(words, places)?.rest ?? words).filter((w) => w !== "remote").map((w) => ({ $regex: wordPattern(w), $options: "i" }));
  const query = must.length ? { ...PAID, $and: must.map((re) => ({ $or: [{ title: re }, { company: re }] })) } : PAID;
  const jobs = (await SavedJob.find(query).select(FIELDS).sort({ createdAt: -1 }).lean()) as unknown as PaidJob[];
  const salaries = searchPay(jobs, text, places);
  const listed = Object.values(salaries.groups).flatMap((g) => [...g.companies.map((c) => c.name), ...g.top.map((t) => t.company)]);
  return { salaries, logos: listed.length ? await getLogosFor([...new Set(listed)].sort()) : {} };
}

// One role's page, worked out once a day like the main one.
export async function getRoleSalaries(slug: string): Promise<{ salaries: RoleSalaries; logos: Record<string, string> } | null> {
  "use cache: remote";
  cacheLife("days");
  cacheTag(COMPANY_LOGOS_TAG);
  const role = ROLE_BY_SLUG.get(slug);
  if (!role) return null;
  await connectDB();
  const jobs = (await SavedJob.find({ ...PAID, ...roleCondition(role) }).select(FIELDS).sort({ createdAt: -1 }).lean()) as unknown as PaidJob[];
  const salaries = buildRoleSalaries(jobs, role);
  const listed = Object.values(salaries.groups).flatMap((g) => [...g.companies.map((c) => c.name), ...g.top.map((t) => t.company)]);
  return { salaries, logos: await getLogosFor([...new Set(listed)].sort()) };
}
