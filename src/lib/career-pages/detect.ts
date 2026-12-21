import type { CareerPageType } from "@/models/MonitoredCompany";

export type Detected = { type: CareerPageType; token: string };

const TOKEN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/;
// Workday pages sometimes start with a language, e.g. /en-US/NVIDIAExternalCareerSite.
const LOCALE = /^[a-z]{2}(-[A-Za-z]{2})?$/;

function firstSegment(path: string) {
  return path.split("/").filter(Boolean)[0] ?? "";
}

function subdomain(host: string, suffix: string) {
  return host.endsWith(suffix) ? host.slice(0, -suffix.length) : "";
}

// Which job-board system a career page address belongs to, from the address alone, with the company's id on it.
// Pages on a company's own domain come back "unknown": finding the system they embed needs the page itself.
export function detectFromUrl(address: string): Detected {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return { type: "unknown", token: "" };
  }
  const host = url.hostname.toLowerCase();
  const first = firstSegment(url.pathname);
  const found = (type: CareerPageType, token: string): Detected => (TOKEN.test(token) ? { type, token } : { type: "unknown", token: "" });

  if (/^(boards|job-boards)(\.eu)?\.greenhouse\.io$/.test(host)) {
    // Embedded boards name the company in ?for=, e.g. boards.greenhouse.io/embed/job_board?for=stripe.
    const token = first === "embed" ? url.searchParams.get("for") ?? "" : first;
    return found("greenhouse", token);
  }
  if (/^jobs(\.eu)?\.lever\.co$/.test(host)) return found("lever", first);
  if (host === "jobs.ashbyhq.com") return found("ashby", first);
  if (host === "jobs.smartrecruiters.com" || host === "careers.smartrecruiters.com") return found("smartrecruiters", first);
  if (host.endsWith(".myworkdayjobs.com")) {
    // e.g. nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite: the tenant and data centre, then the site.
    const parts = url.pathname.split("/").filter(Boolean);
    const site = LOCALE.test(parts[0] ?? "") ? parts[1] : parts[0];
    const tenant = subdomain(host, ".myworkdayjobs.com");
    return site && TOKEN.test(site) && /^[a-z0-9-]+(\.wd\d+)?$/.test(tenant) ? { type: "workday", token: `${tenant}/${site}` } : { type: "unknown", token: "" };
  }
  if (host === "apply.workable.com") return found("workable", first);
  if (host === "jobs.jobvite.com") return found("jobvite", first);
  const sub = (suffix: string) => {
    const s = subdomain(host, suffix);
    return s && !s.includes(".") && s !== "www" ? s : "";
  };
  if (sub(".workable.com")) return found("workable", sub(".workable.com"));
  if (sub(".recruitee.com")) return found("recruitee", sub(".recruitee.com"));
  if (sub(".teamtailor.com")) return found("teamtailor", sub(".teamtailor.com"));
  if (sub(".jobs.personio.de")) return found("personio", sub(".jobs.personio.de"));
  if (sub(".jobs.personio.com")) return found("personio", sub(".jobs.personio.com"));
  if (sub(".bamboohr.com")) return found("bamboohr", sub(".bamboohr.com"));
  return { type: "unknown", token: "" };
}

// Systems whose job feed the scraping method "ats_api" reads.
export function isJobBoardSystem(type: CareerPageType) {
  return !["unknown", "jsonld", "html", "unsupported"].includes(type);
}

// The address of a company's board on its job-board system, from its id there.
export function boardUrl(type: CareerPageType, token: string): string | null {
  if (!token) return null;
  switch (type) {
    case "sitemap":
      return `https://${token}`;
    case "greenhouse":
      return `https://boards.greenhouse.io/${token}`;
    case "lever":
      return `https://jobs.lever.co/${token}`;
    case "ashby":
      return `https://jobs.ashbyhq.com/${token}`;
    case "workable":
      return `https://apply.workable.com/${token}`;
    case "recruitee":
      return `https://${token}.recruitee.com`;
    case "bamboohr":
      return `https://${token}.bamboohr.com/careers`;
    case "personio":
      return `https://${token}.jobs.personio.de`;
    case "workday": {
      const [host, site] = token.split("/");
      return host && site ? `https://${host}.myworkdayjobs.com/${site}` : null;
    }
    default:
      return null;
  }
}
