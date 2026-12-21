import { prettyLocation } from "@/lib/place-names";
import { createHash } from "node:crypto";
import { htmlToText, inUsOrCanada } from "@/lib/job-feeds";

// A job as read from a company's job board or career page, before it's matched against what we already know.
export type ExtractedJob = {
  // The job's id on its source (stable across checks).
  externalId: string;
  title: string;
  url: string;
  // Each place the job is offered, as the source wrote it.
  locations: string[];
  remote: boolean;
  department: string;
  employmentType: string;
  postedAt: Date | null;
  // Plain text; empty when the source lists jobs without descriptions (read later, only for jobs we publish).
  description: string;
  salary: string;
};

const ENTITY = /&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,9});/gi;
const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ensp: " ", emsp: " ", thinsp: " ", shy: "", zwnj: "", zwj: "",
  mdash: "—", ndash: "–", minus: "−", lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“", rdquo: "”", bdquo: "„", laquo: "«", raquo: "»", lsaquo: "‹", rsaquo: "›",
  bull: "•", middot: "·", hellip: "…", rarr: "→", larr: "←", check: "✓", copy: "©", reg: "®", trade: "™", deg: "°", sect: "§", para: "¶", ordm: "º", ordf: "ª",
  euro: "€", pound: "£", yen: "¥", cent: "¢", times: "×", divide: "÷", plusmn: "±", le: "≤", ge: "≥", ne: "≠", frac12: "½", frac14: "¼", frac34: "¾", sup2: "²", sup3: "³", micro: "µ",
  iexcl: "¡", iquest: "¿", szlig: "ß", oelig: "œ", OElig: "Œ", scaron: "š", Scaron: "Š",
};
// Letters with accents: &eacute; is e with an acute accent, and so on for every letter that has one.
const ACCENTS: Record<string, string> = { acute: "\u0301", grave: "\u0300", circ: "\u0302", tilde: "\u0303", uml: "\u0308", cedil: "\u0327", ring: "\u030a", caron: "\u030c" };
const SPECIAL: Record<string, string> = { aelig: "æ", AElig: "Æ", oslash: "ø", Oslash: "Ø" };

function entity(code: string): string | null {
  if (code.startsWith("#")) {
    const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : null;
  }
  const letter = code.match(/^([a-z])(acute|grave|circ|tilde|uml|cedil|ring|caron)$/i);
  return NAMED[code] ?? SPECIAL[code] ?? (letter && ACCENTS[letter[2]] ? (letter[1] + ACCENTS[letter[2]]).normalize("NFC") : null);
}

export function decodeEntities(s: string) {
  return s.replace(ENTITY, (m, e: string) => entity(e) ?? m);
}

// Titles without the gender tags and stray spacing some boards add, e.g. "Engineer (m/f/d)".
export function cleanTitle(title: string) {
  return decodeEntities(title)
    .replace(/\s*[([]\s*(?:[mwfdx*]\s*\/\s*){1,3}[mwfdx*]\s*[)\]]/gi, "")
    .replace(/\s*\((?:all genders|f\/m\/d|m\/f\/x)\)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function textOf(html: string, max = 20_000) {
  // Decoded again at the end: some boards send their HTML with its own codes escaped too ("&amp;mdash;").
  return decodeEntities(htmlToText(decodeEntities(html))).replace(/[ \t]+/g, " ").trim().slice(0, max);
}

export function place(...parts: (string | null | undefined)[]) {
  const seen = new Set<string>();
  return parts
    .map((p) => (p ?? "").trim())
    .filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()))
    .join(", ");
}

const COUNTRY_NAMES: Record<string, string> = { us: "United States", usa: "United States", ca: "Canada", can: "Canada" };
export function countryName(code: string | null | undefined) {
  const c = (code ?? "").trim();
  return COUNTRY_NAMES[c.toLowerCase()] ?? c;
}

// Whether the job is open to people in the US or Canada: any of its places is there, or it's remote with no
// place named elsewhere.
// Titles sometimes say where a remote job is open ("Engineer - EMEA Remote") when its places don't.
const TITLE_ELSEWHERE = /\b(emea|europe|european|eu|uk|united kingdom|apac|asia|latam|latin america|india|germany|france|spain|poland|netherlands|ireland|australia|japan|singapore|brazil|mexico|israel)\b/i;
const TITLE_HERE = /\b(us|usa|u\.s\.|united states|canada|north america|americas|amer)\b/i;

export function inRegion(job: Pick<ExtractedJob, "locations" | "remote"> & { title?: string }) {
  const BARE = /^\s*(remote|anywhere|worldwide|work from home)?\s*$/i;
  const named = job.locations.filter((l) => !BARE.test(l));
  if (named.some(inUsOrCanada)) return true;
  if (named.length) return false;
  if (!job.remote && !job.locations.some((l) => /\S/.test(l))) return false;
  const title = job.title ?? "";
  return TITLE_HERE.test(title) || !TITLE_ELSEWHERE.test(title);
}

// Whether a job says where it is at all: a place, or remote. Reblet takes jobs from every country, so this is the
// only place rule left; a job with neither (Workday's "3 Locations" before its own page is read) can't be listed.
export function hasPlace(job: Pick<ExtractedJob, "locations" | "remote">) {
  return job.remote || job.locations.some((l) => /\S/.test(l));
}

// The label shown on Reblet: up to three places, US and Canada first.
export function locationLabel(job: Pick<ExtractedJob, "locations" | "remote">) {
  const ours = job.locations.filter(inUsOrCanada);
  const rest = job.locations.filter((l) => !inUsOrCanada(l));
  const places = [...ours, ...rest].slice(0, 3);
  const label = places.join("; ");
  if (!label) return job.remote ? "Remote" : "";
  return job.remote && !/remote/i.test(label) ? `${label} (Remote)` : label;
}

// Reblet's job types, from the source's employment type and the title.
export function experienceType(employmentType: string, title: string) {
  const t = `${employmentType} ${title}`.toLowerCase();
  if (/co-?op/.test(t)) return "Co-op";
  if (/\bintern(ship)?s?\b|werkstudent|working student/.test(t)) return "Internship";
  if (/contract|freelance|temporary|temp\b|fixed[- ]term/.test(employmentType.toLowerCase())) return "Contract";
  if (/part[- ]?time/.test(employmentType.toLowerCase())) return "Part-time";
  return "Full-time";
}

const CURRENCY: Record<string, string> = { USD: "$", CAD: "CA$", EUR: "€", GBP: "£" };
export function salaryText(min?: number | null, max?: number | null, currency = "USD", unit = "") {
  if (!min && !max) return "";
  const sym = CURRENCY[currency.toUpperCase()] ?? `${currency.toUpperCase()} `;
  const fmt = (n: number) => `${sym}${Math.round(n).toLocaleString("en-US")}`;
  const range = min && max && min !== max ? `${fmt(min)}–${fmt(max)}` : fmt((min || max)!);
  const per = unit.toLowerCase().replace(/^per[- ]/, "");
  const label = /hour/.test(per) ? " per hour" : /year|annual/.test(per) ? " per year" : /month/.test(per) ? " per month" : "";
  return `${range}${label}`;
}

// A date the source gave, if it's believable.
export function postedDate(value: unknown, now = Date.now()): Date | null {
  if (value == null || value === "") return null;
  const d = typeof value === "number" ? new Date(value) : new Date(String(value));
  const t = d.getTime();
  if (!Number.isFinite(t) || t > now + 86_400_000 || t < Date.parse("2000-01-01")) return null;
  return d;
}

// Changes to these mean the posting changed.
export function fingerprint(job: ExtractedJob) {
  return createHash("sha1").update([job.title, job.locations.join("|"), job.url, job.remote ? "r" : ""].join("\n")).digest("hex");
}

// Postings that are the same role in several places share this key.
export function roleKey(title: string) {
  return cleanTitle(title).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

// Some boards write places as codes: "US-CA-Menlo Park" or "USA - New York, NY" read better as "Menlo Park, CA".
export function tidyPlace(p: string) {
  const office = prettyLocation(p);
  if (office !== p) return office;
  const coded = p.match(/^(?:US|USA|CA|CAN)\s*-\s*([A-Z]{2})\s*-\s*(.+)$/);
  if (coded) return `${coded[2].trim()}, ${coded[1]}`;
  return p.replace(/^(?:US|USA)\s+-\s+(?=.+,\s*[A-Z]{2}$)/, "");
}

export function finish(job: ExtractedJob): ExtractedJob {
  const seen = new Set<string>();
  const locations = (job.locations ?? [])
    .map((l) => tidyPlace(decodeEntities(String(l ?? "")).replace(/\s+/g, " ").trim()))
    .filter((l) => l && !seen.has(l.toLowerCase()) && seen.add(l.toLowerCase()));
  return {
    ...job,
    title: cleanTitle(String(job.title ?? "")),
    locations,
    remote: job.remote || locations.some((l) => /\bremote\b/i.test(l)),
    department: decodeEntities(job.department ?? "").trim(),
    employmentType: (job.employmentType ?? "").trim(),
    salary: job.salary ?? "",
    description: job.description ?? "",
  };
}
