// Search result titles and descriptions for job and company pages. People search "<company> internship",
// "<company> careers" or "<company> new grad", so titles lead with the company name and the kind of role,
// and descriptions say where, what it pays and when it was posted instead of a clipped job snippet.
import { cleanSnippet, formatSalary } from "./utils";
import { parseJobLocation } from "./job-location";
import { levelOf } from "./job-levels";

type JobLike = {
  title: string;
  company: string;
  location?: string;
  salary?: string;
  snippet?: string;
  experienceType?: string;
  createdAt?: string;
};

export type JobKind = "Internship" | "Co-op" | "New Grad" | "Job";

export function jobKind(job: Pick<JobLike, "title" | "experienceType">): JobKind {
  const text = `${job.experienceType ?? ""} ${job.title}`.toLowerCase();
  if (/co-?op\b/.test(text)) return "Co-op";
  if (/\bintern(ship)?s?\b|apprentice/.test(text)) return "Internship";
  if (/new grad|graduate|entry[- ]level|university grad|early career|junior/.test(text) || job.experienceType === "Full-time") return "New Grad";
  return "Job";
}

// Cut text at a word boundary so search results never end mid-word.
export function clipWords(text: string, max: number) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.\-–]+$/, "")}…`;
}

// "Austin, TX", "Toronto, ON + 1 more", "Remote (US)".
export function shortLocation(location: string | undefined) {
  const parsed = parseJobLocation(location);
  const first = parsed.places[0];
  if (!first && parsed.remote) return `Remote${parsed.remoteCountries.length ? ` (${parsed.remoteCountries.join(", ")})` : ""}`;
  // Outside the US and Canada: as the company wrote it.
  if (!first && !parsed.countries.length) return (location ?? "").trim();
  if (!first) return parsed.countries.map((c) => (c === "CA" ? "Canada" : "United States")).join(" or ");
  const place = [first.locality, first.region].filter(Boolean).join(", ");
  const more = parsed.places.length - 1;
  return `${place}${more > 0 ? ` + ${more} more` : ""}${parsed.remote ? " or remote" : ""}`;
}

function postedOn(date: string | undefined) {
  if (!date) return "";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

// The job title without a trailing "at Company" or a leading company name, which the search title adds itself.
function bareTitle(job: Pick<JobLike, "title" | "company">) {
  let t = job.title.trim();
  const company = job.company.trim();
  if (!company) return t;
  const esc = company.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  t = t.replace(new RegExp(`\\s+(at|@|-|–)\\s+${esc}$`, "i"), "");
  t = t.replace(new RegExp(`^${esc}\\s*[-–:|]?\\s+`, "i"), "");
  return t || job.title;
}

const KIND_LABEL: Record<JobKind, string> = {
  Internship: "Internship",
  "Co-op": "Co-op",
  "New Grad": "Careers",
  Job: "Careers",
};

// "SambaNova Internship: Machine Learning Engineer Intern" (the layout adds nothing; pages append " | Reblet").
export function jobSeoTitle(job: JobLike) {
  const title = bareTitle(job);
  const label = KIND_LABEL[jobKind(job)];
  // "Hootsuite: Co-op/Intern, Software Development", not "Hootsuite Co-op: Co-op/Intern, ...".
  const said = new RegExp(`\\b${label.replace("-", "-?")}`, "i").test(title);
  return `${job.company}${said ? "" : ` ${label}`}: ${title}`;
}

export function jobSeoDescription(job: JobLike, max = 158) {
  const where = shortLocation(job.location);
  const pay = job.salary && job.salary.length <= 40 ? formatSalary(job.salary) : "";
  const posted = postedOn(job.createdAt);
  const facts = [where, pay, posted && `Posted ${posted}`].filter(Boolean).join(" · ");
  const lead = `${job.company} is hiring: ${bareTitle(job)}.${facts ? ` ${facts}.` : ""}`;
  const rest = cleanSnippet(job.snippet ?? "");
  if (!rest || lead.length >= max - 20) return clipWords(lead, max);
  return clipWords(`${lead} ${rest}`, max);
}

// Company page title and description from the roles it has open right now. People search "<company> careers",
// "<company> jobs" and "<company> internships", so the title starts with one of those, and it says only what is
// true: a senior or manager role is never called a new grad job.
export function companySeo(company: string, jobs: JobLike[]) {
  const n = jobs.length;
  const interns = jobs.filter((j) => levelOf(j.title, j.experienceType) === "Internship").length;
  const early = jobs.filter((j) => ["Internship", "Entry level"].includes(levelOf(j.title, j.experienceType))).length;
  const others = n - interns;
  const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const title =
    interns === n
      ? `${company} Internships 2027: ${plural(n, "Open Role", "Open Roles")}`
      : interns > 0
        ? `${company} Careers: ${plural(others, "Job", "Jobs")} & ${plural(interns, "Internship", "Internships")} Open`
        : `${company} Careers: ${plural(n, "Open Job", "Open Jobs")}`;

  const places = [...new Set(jobs.map((j) => shortLocation(j.location).replace(/ \+ \d+ more| or remote/g, "")).filter(Boolean))].slice(0, 3);
  const examples = jobs.slice(0, 2).map((j) => bareTitle(j)).join("; ");
  const who = early * 2 >= n ? " for students and new grads" : "";
  const roles = plural(n, "open role", "open roles");
  const description = clipWords(
    `${company} is hiring: ${roles}${who}${places.length ? ` in ${places.join(" · ")}` : ""}, including ${examples}. See pay and locations, then apply on ${company}'s own site.`,
    158,
  );
  return { title, description };
}

// ---- Structured data ----

// JSON for a script tag, with "<" escaped so a job's text can't close it.
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

// The trail of pages above this one, which Google shows in place of the address.
export function breadcrumbJsonLd(trail: [name: string, path: string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `https://www.reblet.com${path}` })),
  };
}
