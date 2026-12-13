import { createHash } from "node:crypto";
import { countryName, finish, place, postedDate, salaryText, textOf, type ExtractedJob } from "./normalize";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : isObj(v) && typeof v.name === "string" ? v.name : "");

// Every JSON-LD object on the page, including those nested in @graph or arrays.
export function jsonLdObjects(html: string): Obj[] {
  const out: Obj[] = [];
  const re = /<script[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    let data: unknown;
    try {
      data = JSON.parse(m[1].trim().replace(/^<!--|-->$/g, ""));
    } catch {
      continue;
    }
    const walk = (v: unknown, depth: number) => {
      if (depth > 4) return;
      for (const item of list(v)) {
        if (!isObj(item)) continue;
        out.push(item);
        if (item["@graph"]) walk(item["@graph"], depth + 1);
        if (item.itemListElement) walk(list(item.itemListElement).map((e) => (isObj(e) && e.item ? e.item : e)), depth + 1);
      }
    };
    walk(data, 0);
  }
  return out;
}

const isPosting = (o: Obj) => list(o["@type"]).some((t) => t === "JobPosting");

function placeOf(loc: unknown) {
  if (!isObj(loc)) return str(loc);
  const a = isObj(loc.address) ? loc.address : loc;
  if (typeof a === "string") return a;
  return place(str(a.addressLocality), str(a.addressRegion), countryName(str(a.addressCountry))) || str(loc.name);
}

function postingToJob(o: Obj, pageUrl: string): ExtractedJob | null {
  const title = str(o.title) || str(o.name);
  if (!title) return null;
  const url = str(o.url) || pageUrl;
  const id = str(isObj(o.identifier) ? o.identifier.value : o.identifier);
  const locations = list(o.jobLocation).map(placeOf).filter(Boolean);
  const remote = list(o.jobLocationType).some((t) => /telecommute/i.test(str(t)));
  if (remote) {
    // Remote jobs name who may apply instead of a place.
    for (const req of list(o.applicantLocationRequirements)) {
      const name = countryName(str(isObj(req) ? req.name ?? req : req));
      if (name) locations.push(`Remote, ${name}`);
    }
  }
  const salary = isObj(o.baseSalary) ? o.baseSalary : null;
  const value = salary && isObj(salary.value) ? salary.value : null;
  return finish({
    externalId: id || url || createHash("sha1").update(`${title}|${locations.join("|")}`).digest("hex"),
    title,
    url: (() => {
      try {
        return new URL(url, pageUrl).toString();
      } catch {
        return pageUrl;
      }
    })(),
    locations,
    remote,
    department: "",
    employmentType: list(o.employmentType).map(str).join(", "),
    postedAt: postedDate(o.datePosted),
    description: textOf(str(o.description)),
    salary: value ? salaryText(Number(value.minValue ?? value.value) || null, Number(value.maxValue) || null, str(salary?.currency) || "USD", str(value.unitText)) : "",
  });
}

// Jobs a page describes with schema.org JobPosting data.
export function readJsonLd(html: string, pageUrl: string): ExtractedJob[] {
  const jobs = jsonLdObjects(html).filter(isPosting).map((o) => postingToJob(o, pageUrl)).filter((j): j is ExtractedJob => j !== null);
  const seen = new Set<string>();
  return jobs.filter((j) => !seen.has(j.externalId) && seen.add(j.externalId));
}
