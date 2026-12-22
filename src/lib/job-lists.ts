// The list pages people search for: "<role> jobs", "jobs in <city>", "<role> jobs in <state>". Each is a fixed
// filter over the open jobs, at /jobs/roles/<role>, /jobs/in/<place> and /jobs/roles/<role>/<place>.
import { jobCountries, parseJobLocation, regionCode } from "./job-location";
import { parsePay } from "./pay";
import { countriesNamed, countryByCode, countryByName, countryPhrase } from "./world-countries";
import { CITIES, prettyLocation } from "./place-names";
import type { PlaceName } from "./place-search";

// Fewer open jobs than this and a list isn't worth a search result: it stays out of Google and the sitemap until it
// has more. A role in one place needs more, since it repeats jobs its role and its place already list.
export const MIN_LIST_JOBS = 5;
export const MIN_COMBO_JOBS = 10;

// ---- Roles ----

// `re` is matched against job titles, by MongoDB and here alike. `name` reads before "jobs".
export type ListRole = { slug: string; name: string; re: string; intern?: boolean };

export const LIST_ROLES: ListRole[] = [
  { slug: "software-engineer", name: "Software Engineer", re: "\\b(software|full[- ]?stack|front[- ]?end|back[- ]?end|web|mobile|ios|android) (development |engineering )?(engineer|developer)|\\bswe\\b|\\bsde\\b|member of technical staff" },
  { slug: "full-stack-engineer", name: "Full Stack Engineer", re: "\\bfull[- ]?stack\\b" },
  { slug: "frontend-engineer", name: "Frontend Engineer", re: "\\bfront[- ]?end\\b" },
  { slug: "backend-engineer", name: "Backend Engineer", re: "\\bback[- ]?end\\b" },
  { slug: "mobile-engineer", name: "Mobile Engineer", re: "\\b(ios|android|mobile)\\b.*\\b(engineer|developer)\\b" },
  { slug: "devops-engineer", name: "DevOps & SRE", re: "\\b(devops|site reliability|sre|infrastructure engineer|platform engineer|cloud engineer)\\b" },
  { slug: "security-engineer", name: "Security Engineer", re: "\\b(security|cybersecurity|appsec)\\b.*\\b(engineer|analyst|architect)\\b" },
  { slug: "machine-learning-engineer", name: "Machine Learning & AI Engineer", re: "\\b(machine learning|ml|ai|deep learning|applied ai|applied scientist|research)\\b.*\\b(engineer|scientist|researcher)\\b" },
  { slug: "data-engineer", name: "Data Engineer", re: "\\b(data|analytics) engineer" },
  { slug: "data-scientist", name: "Data Scientist", re: "\\bdata scien(ce|tist)" },
  { slug: "data-analyst", name: "Data Analyst", re: "\\b(data|business|business intelligence|bi|analytics|product|operations|reporting) analyst" },
  { slug: "embedded-engineer", name: "Embedded & Firmware Engineer", re: "\\b(embedded|firmware)\\b" },
  { slug: "hardware-engineer", name: "Hardware Engineer", re: "\\b(hardware|electrical|electronics|asic|fpga|rf|pcb|silicon)\\b.*\\b(engineer|designer)\\b" },
  { slug: "mechanical-engineer", name: "Mechanical Engineer", re: "\\bmechanical\\b.*\\b(engineer|designer)" },
  { slug: "manufacturing-engineer", name: "Manufacturing Engineer", re: "\\b(manufacturing|process|production|industrial) engineer" },
  { slug: "quality-engineer", name: "QA & Test Engineer", re: "\\b(qa|quality|test|sdet|validation)\\b.*\\b(engineer|analyst|technician)\\b" },
  { slug: "systems-engineer", name: "Systems Engineer", re: "\\bsystems? engineer" },
  { slug: "technician", name: "Technician", re: "\\btechnicians?\\b" },
  { slug: "product-manager", name: "Product Manager", re: "\\bproduct (manager|management|owner|lead)|\\bof product\\b" },
  { slug: "program-manager", name: "Program & Project Manager", re: "\\b(program|project|delivery) (manager|management|coordinator)" },
  { slug: "engineering-manager", name: "Engineering Manager", re: "\\bengineering manager|\\bmanager,? (of )?(software )?engineering|\\b(director|head|vp),? (of )?(software )?engineering" },
  { slug: "product-designer", name: "Product & UX Designer", re: "\\b(product|ux|ui|ui/ux|visual|graphic|brand|web|interaction) design(er)?\\b" },
  { slug: "account-executive", name: "Account Executive", re: "\\baccount executive" },
  { slug: "sales-development-representative", name: "Sales Development Representative", re: "\\b(sales|business) development (rep|representative)|\\b(sdr|bdr)\\b" },
  { slug: "sales", name: "Sales", re: "\\b(sales|account executive|account manager|business development)\\b" },
  { slug: "solutions-engineer", name: "Solutions Engineer", re: "\\b(solutions?|sales|forward deployed|customer|implementation|deployed) (engineer|architect|consultant)" },
  { slug: "customer-success-manager", name: "Customer Success", re: "\\bcustomer success\\b|\\bsuccess manager" },
  { slug: "customer-support", name: "Customer Support", re: "\\b(customer|technical|product|client) (support|service|experience)\\b|\\bsupport (specialist|engineer|representative|associate)" },
  { slug: "marketing", name: "Marketing", re: "\\bmarketing\\b|\\b(seo|content strategist|social media|communications manager)\\b" },
  { slug: "recruiter", name: "Recruiting & HR", re: "\\b(recruit(er|ing|ment)|talent|human resources|hr|people operations|people partner|hrbp)\\b" },
  { slug: "accountant", name: "Accounting", re: "\\b(accountant|accounting|controller|payroll|bookkeeper|accounts (payable|receivable))\\b" },
  { slug: "financial-analyst", name: "Finance", re: "\\b(financ(e|ial)|fp&a|treasury|investment)\\b" },
  { slug: "operations", name: "Operations", re: "\\b(operations|supply chain|logistics|procurement|sourcing)\\b.*\\b(manager|associate|analyst|specialist|lead|coordinator|director)\\b" },
  { slug: "legal", name: "Legal & Compliance", re: "\\b(counsel|attorney|paralegal|legal|compliance)\\b" },
  { slug: "executive-assistant", name: "Executive & Administrative Assistant", re: "\\b(executive|administrative|office) (assistant|coordinator|manager)|\\breceptionist" },
  // Internships by field: "software engineering internships" is its own search, apart from software jobs.
  { slug: "software-engineering-internships", name: "Software Engineering Internship", re: "\\b(software|full[- ]?stack|front[- ]?end|back[- ]?end|web|mobile|ios|android|swe|developer|computer science)\\b", intern: true },
  { slug: "data-science-internships", name: "Data Science & AI Internship", re: "\\b(data|machine learning|ml|ai|research|analytics)\\b", intern: true },
  { slug: "hardware-internships", name: "Hardware & Electrical Internship", re: "\\b(hardware|electrical|electronics|asic|fpga|embedded|firmware|rf)\\b", intern: true },
  { slug: "mechanical-engineering-internships", name: "Mechanical Engineering Internship", re: "\\b(mechanical|manufacturing|aerospace|structur(al|es)|propulsion)\\b", intern: true },
  { slug: "product-internships", name: "Product & Design Internship", re: "\\b(product|design|designer|ux)\\b", intern: true },
  { slug: "business-internships", name: "Business, Finance & Marketing Internship", re: "\\b(business|financ(e|ial)|marketing|sales|accounting|operations|strategy|hr|people|recruiting)\\b", intern: true },
];
export const ROLE_BY_SLUG = new Map(LIST_ROLES.map((r) => [r.slug, r]));

const INTERN = /\bintern(ship)?s?\b|\bco-?op\b/i;
const COMPILED = LIST_ROLES.map((r) => ({ role: r, re: new RegExp(r.re, "i") }));

// The roles one job belongs to, the same way the database condition decides it.
export function rolesOf(title: string, experienceType = ""): ListRole[] {
  const intern = experienceType === "Internship" || INTERN.test(title);
  return COMPILED.filter(({ role, re }) => Boolean(role.intern) === intern && re.test(title)).map(({ role }) => role);
}

// The database condition for a role. Internships are listed apart from jobs.
export function roleCondition(role: ListRole): Record<string, unknown> {
  const title = { title: { $regex: role.re, $options: "i" } };
  const intern = [{ experienceType: "Internship" }, { title: { $regex: INTERN } }];
  return role.intern ? { $and: [title, { $or: intern }] } : { $and: [title, { $nor: intern }] };
}

// "Software Engineer Jobs", "Data Science & AI Internships".
export const roleJobs = (r: ListRole) => (r.intern ? `${r.name}s` : `${r.name} Jobs`);

// ---- Places ----

export type ListPlace = {
  slug: string;
  // "Austin, TX", "California", "the United States".
  name: string;
  // Without the state, for titles: "Austin".
  short: string;
  kind: "city" | "region" | "country";
  // Two-letter country code: "US", "CA", "GB", "IN"…
  country: string;
  jobs: number;
  newest: string;
  // The location labels, as companies write them, that are in this place.
  labels: string[];
};
export type PlaceInfo = Omit<ListPlace, "labels">;
export type LabelRow = { label: string; jobs: number; newest: string };

const REGION_NAMES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York State", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington State", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  AB: "Alberta", BC: "British Columbia", MB: "Manitoba", NB: "New Brunswick", NL: "Newfoundland and Labrador", NS: "Nova Scotia", ON: "Ontario", PE: "Prince Edward Island", QC: "Quebec", SK: "Saskatchewan", YT: "Yukon", NT: "Northwest Territories", NU: "Nunavut",
};

// Most US labels end in a state ("Austin, TX", "Austin, Texas") or name the country.
const CANADIAN = new Set(["AB", "BC", "MB", "NB", "NL", "NS", "ON", "PE", "QC", "SK", "YT", "NT", "NU"]);
const STATES = Object.entries(REGION_NAMES).filter(([code]) => !CANADIAN.has(code));
export const US_LABEL = `\\b(US|USA|United States)\\b|, ?(DC|${STATES.flatMap(([code, name]) => [code, name.replace(/ State$/, "")]).join("|")})\\b`;

// The database condition for "at one of these labels", out of all the labels there are, as short as it can be said:
// a big country has thousands, and sending them all takes the database seconds. So it names those that are in, or those
// that aren't, or for the US a pattern and its exceptions. All three find the same jobs.
export function placesCondition(labels: string[], all: string[]): Record<string, unknown> {
  if (labels.length < 500) return { location: { $in: labels } };
  const chosen = new Set(labels), us = new RegExp(US_LABEL);
  const others = all.filter((l) => !chosen.has(l));
  const missed = labels.filter((l) => !us.test(l)), wrong = others.filter((l) => us.test(l));
  if (missed.length + wrong.length < Math.min(labels.length, others.length)) return { $or: [{ location: { $regex: US_LABEL, $nin: wrong } }, { location: { $in: missed } }] };
  return labels.length <= others.length ? { location: { $in: labels } } : { location: { $nin: ["", ...others] } };
}

export function slugify(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// One spelling per city.
const CITY_ALIASES: Record<string, string> = { "new york city": "New York", nyc: "New York", montréal: "Montreal", québec: "Quebec City", "san francisco bay area": "San Francisco", "washington d.c.": "Washington", "washington dc": "Washington" };

// A real city name: letters only, so no streets, suites or building numbers.
const cityName = (locality: string) => {
  const city = CITY_ALIASES[locality.toLowerCase()] ?? locality;
  return /^\p{L}[\p{L}\s.'’-]{1,40}$/u.test(city) && !/\b(area|metro|greater|hybrid|remote|county|multiple|various|campus|building|suite|floor)\b/i.test(city) ? city : "";
};

// Every place the open jobs name. A city's address has its state ("austin-tx"), so it never depends on which other
// cities share its name, and a job's own page can link to it without asking the database.
export function buildPlaces(rows: LabelRow[]): ListPlace[] {
  const found = new Map<string, Omit<ListPlace, "slug">>();
  const add = (key: string, row: LabelRow, place: Pick<ListPlace, "name" | "short" | "kind" | "country">) => {
    const p = found.get(key);
    if (!p) found.set(key, { ...place, jobs: row.jobs, newest: row.newest, labels: [row.label] });
    else if (p.labels[p.labels.length - 1] !== row.label) {
      p.jobs += row.jobs;
      p.labels.push(row.label);
      if (row.newest > p.newest) p.newest = row.newest;
    }
  };
  for (const row of rows) {
    const parsed = parseJobLocation(prettyLocation(row.label));
    const named = jobCountries(row.label);
    const countries = new Set([...parsed.places.map((p) => p.country), ...parsed.countries, ...named.map((c) => (c === "Canada" ? "CA" : c === "United States" ? "US" : null))]);
    if (countries.has("US")) add("US", row, { name: "the United States", short: "the US", kind: "country", country: "US" });
    if (countries.has("CA")) add("CA", row, { name: "Canada", short: "Canada", kind: "country", country: "CA" });
    // Everywhere else: the country, and the city when the label names one ("London, United Kingdom").
    for (const name of named) {
      const c = countryByName(name);
      if (c) add(`w:${c.code}`, row, { name: countryPhrase(c), short: c.name, kind: "country", country: c.code });
    }
    for (const { locality, country } of parsed.abroad) {
      const c = countryByCode(country);
      const city = cityName(locality);
      if (c && city && !countriesNamed(city).length) add(`c:${slugify(city)}:${c.code}`, row, { name: `${city}, ${c.name}`, short: city, kind: "city", country: c.code });
    }
    for (const { locality, region, country } of parsed.places) {
      const code = regionCode(region);
      if (!code) continue;
      if (REGION_NAMES[code]) add(`r:${code}`, row, { name: REGION_NAMES[code], short: REGION_NAMES[code], kind: "region", country });
      const city = cityName(locality);
      if (!city) continue;
      add(`c:${slugify(city)}:${code}`, row, { name: `${city}, ${code}`, short: city, kind: "city", country });
    }
  }
  return [...found]
    .map(([key, p]) => ({ ...p, slug: key === "US" ? "united-states" : slugify(p.name.replace(/^the /, "")) }))
    .sort((a, b) => b.jobs - a.jobs || a.slug.localeCompare(b.slug));
}

// A place as the location filter names it ("Austin, TX", "United States"), and a state's or province's two letters. Georgia
// the state says so, as Georgia is a country too.
export function placeName(p: PlaceInfo): PlaceName {
  if (p.kind === "country") return [p.name.replace(/^the /, "")];
  if (p.kind === "city") return [p.name];
  return [p.name === "Georgia" ? "Georgia, US" : p.name, regionCode(p.name.replace(/ State$/, ""))];
}

// A place by its address. A city's name alone ("austin", as these pages were once addressed) finds the one with the
// most jobs.
export function findPlace(places: ListPlace[], slug: string): ListPlace | undefined {
  return places.find((p) => p.slug === slug) ?? places.find((p) => p.kind === "city" && slugify(p.short) === slug);
}

// The list pages one job belongs to, worked out from the job alone: its role, its city if it's a well-known one (others
// may have too few jobs for a list), and its state, province or country.
export function listsFor(title: string, experienceType: string, location: string): { href: string; label: string }[] {
  const out: { href: string; label: string }[] = [];
  const [role] = rolesOf(title, experienceType);
  if (role) out.push({ href: `/jobs/roles/${role.slug}`, label: roleJobs(role) });
  const parsed = parseJobLocation(prettyLocation(location));
  const first = parsed.places.find((p) => regionCode(p.region));
  const code = regionCode(first?.region ?? "");
  const city = cityName(first?.locality ?? "");
  if (city && (CITIES[city.toLowerCase()] || CITIES[`${city}, ${code}`.toLowerCase()])) out.push({ href: `/jobs/in/${slugify(`${city}, ${code}`)}`, label: `Jobs in ${city}, ${code}` });
  if (REGION_NAMES[code]) out.push({ href: `/jobs/in/${slugify(REGION_NAMES[code])}`, label: `Jobs in ${REGION_NAMES[code]}` });
  if (!first) for (const c of parsed.countries) out.push({ href: `/jobs/in/${c === "CA" ? "canada" : "united-states"}`, label: `Jobs in ${c === "CA" ? "Canada" : "the United States"}` });
  if (parsed.remote) out.push({ href: "/jobs/remote", label: "Remote jobs" });
  return out;
}

// ---- What a list says about its own jobs ----

export type ListFacts = {
  companies: { name: string; jobs: number }[];
  companyCount: number;
  // The middle half of yearly pay among jobs that state it in the place's own currency.
  pay: { low: number; high: number; currency: string } | null;
  remote: number;
  newWeek: number;
};

export function payRange(salaries: string[], currency: string): ListFacts["pay"] {
  const mids = salaries
    .map(parsePay)
    .filter((p) => p && p.unit === "YEAR" && (p.currency ?? "USD") === currency)
    .map((p) => (p!.min + p!.max) / 2)
    .sort((a, b) => a - b);
  if (mids.length < 8) return null;
  const at = (q: number) => Math.round(mids[Math.floor((mids.length - 1) * q)] / 1_000) * 1_000;
  return { low: at(0.25), high: at(0.75), currency };
}

const n = (v: number) => v.toLocaleString("en-US");
const list = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const SIGNS: Record<string, string> = { USD: "$", CAD: "CA$", GBP: "£", EUR: "€", INR: "₹", AUD: "A$", JPY: "¥" };
const money = (v: number, c: string) => (SIGNS[c] ? `${SIGNS[c]}${n(v)}` : `${n(v)} ${c}`);

// The paragraph under a list's title: only what its jobs say right now.
export function listIntro(what: string, total: number, f: ListFacts): string {
  const top = f.companies.slice(0, 3).map((c) => c.name);
  return [
    `${n(total)} open ${what} from ${f.companyCount === 1 ? "one company" : `${n(f.companyCount)} companies`}${f.companyCount > 3 && top.length === 3 ? `, with the most at ${list(top)}` : ""}.`,
    f.pay ? `Where a yearly salary is listed, the middle half pay ${money(f.pay.low, f.pay.currency)} to ${money(f.pay.high, f.pay.currency)}.` : "",
    f.remote > 0 && f.remote < total ? `${n(f.remote)} can be done remotely.` : "",
    f.newWeek > 0 ? `${n(f.newWeek)} ${f.newWeek === 1 ? "was" : "were"} posted in the last 7 days.` : "",
  ].filter(Boolean).join(" ");
}
