import { revalidateTag } from "next/cache";
import { COMPANY_LOGOS_TAG, ensureCompanyLogo } from "@/lib/company-logos";
import { CompanyLogo } from "@/models/CompanyLogo";
import { MonitoredCompany } from "@/models/MonitoredCompany";
import { SavedJob } from "@/models/SavedJob";
import { politeFetch } from "./fetcher";
import { defaultDeps, type Deps } from "./http";

// Companies found by discovery come with only a job-board address, so their website (which the logo finder needs) is
// unknown. Their board page usually says it: Ashby lists the website and a square logo, Greenhouse either forwards to
// the company's own careers page or shows the company's logo, and Lever shows the logo.
export type Identity = { domain: string; logo: string };

// Job boards, social sites and shared hosts: never a company's own website.
const NOT_COMPANY =
  /(^|\.)(greenhouse\.io|greenhouse\.com|lever\.co|ashbyhq\.com|workable\.com|recruitee\.com|myworkdayjobs\.com|myworkday\.com|smartrecruiters\.com|linkedin\.com|glassdoor\.com|indeed\.com|google\.com|googleapis\.com|gstatic\.com|facebook\.com|twitter\.com|x\.com|instagram\.com|youtube\.com|tiktok\.com|outlook\.com|microsoft\.com|cloudflare\.com|jsdelivr\.net|amazonaws\.com|cloudfront\.net|w3\.org|schema\.org|eeoc\.gov|dol\.gov)$/i;

const flat = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

// The registrable part of a host: careers.acme.com → acme.com, jobs.acme.co.uk → acme.co.uk.
export function rootDomain(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  const parts = h.split(".");
  return parts.slice(/\.(co|com|org|net|ac|gov)\.[a-z]{2}$/.test(h) ? -3 : -2).join(".");
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

// Whether a domain plausibly belongs to the company: its name and the domain's first label overlap
// (Lucid Motors → lucidmotors.com, Weekday AI → weekday.works, Base Power → basepowercompany.com).
export function domainMatchesName(domain: string, name: string): boolean {
  const label = flat(domain.split(".")[0]);
  const n = flat(name);
  if (label.length < 3 || n.length < 3) return false;
  return n.includes(label) || label.includes(n) || (label.length >= 5 && n.length >= 5 && label.slice(0, 5) === n.slice(0, 5));
}

// The company's own site among the page's links: the most linked domain that matches its name.
function linkedDomain(html: string, name: string): string {
  const counts = new Map<string, number>();
  for (const m of html.matchAll(/href=["'](https?:\/\/[^"'\s>]+)/gi)) {
    const host = hostOf(m[1]);
    if (!host || NOT_COMPANY.test(host)) continue;
    const root = rootDomain(host);
    if (domainMatchesName(root, name)) counts.set(root, (counts.get(root) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

const unescape = (s: string) => s.replace(/\\u002F/gi, "/").replace(/\\\//g, "/").replace(/&amp;/g, "&");

// Reads the company's website and logo from its board page. finalUrl is where the board address ended up after
// redirects: a board that forwards to the company's own site gives the domain directly.
export function readIdentity(type: string, html: string, finalUrl: string, name: string): Identity {
  const landed = hostOf(finalUrl);
  // Only when the site it forwards to is plausibly the company's own (some forward to a shared hiring site).
  const forwarded = landed && !NOT_COMPANY.test(landed) && domainMatchesName(rootDomain(landed), name) ? rootDomain(landed) : "";

  if (type === "ashby") {
    const site = unescape(html.match(/"publicWebsite"\s*:\s*"([^"]+)"/)?.[1] ?? "");
    const host = hostOf(site);
    const logo = unescape(html.match(/"logoSquareImageUrl"\s*:\s*"(https:[^"]+)"/)?.[1] ?? "");
    return { domain: host && !NOT_COMPANY.test(host) ? rootDomain(host) : forwarded || linkedDomain(html, name), logo };
  }
  if (type === "greenhouse") {
    const logo = unescape(html.match(/<img[^>]+src=["'](https:\/\/[^"']+\/logos\/[^"']+)["']/i)?.[1] ?? "");
    return { domain: forwarded || linkedDomain(html, name), logo };
  }
  if (type === "lever") {
    const logo = unescape(html.match(/main-header-logo[^>]*>\s*<img[^>]+src=["'](https:\/\/[^"']+)["']/i)?.[1] ?? "");
    return { domain: forwarded || linkedDomain(html, name), logo };
  }
  return { domain: forwarded || linkedDomain(html, name), logo: "" };
}

const BOARD_PAGE: Record<string, (token: string) => string> = {
  ashby: (t) => `https://jobs.ashbyhq.com/${encodeURIComponent(t)}`,
  greenhouse: (t) => `https://boards.greenhouse.io/${encodeURIComponent(t)}`,
  lever: (t) => `https://jobs.lever.co/${encodeURIComponent(t)}`,
};

type CompanyRef = { _id: unknown; name: string; domain?: string; careerPageType?: string; atsToken?: string; logoCheckedAt?: Date };

// Reads the board page once, politely (robots.txt, per-host spacing).
export async function findIdentity(company: CompanyRef, deps: Deps = defaultDeps): Promise<Identity> {
  const page = company.careerPageType && company.atsToken ? BOARD_PAGE[company.careerPageType]?.(company.atsToken) : undefined;
  if (!page) return { domain: "", logo: "" };
  const res = await politeFetch(page, { conditional: false, maxBytes: 3_000_000 }, deps);
  if (res.outcome !== "ok" || !res.body) return { domain: "", logo: "" };
  return readIdentity(company.careerPageType!, res.body, res.finalUrl, company.name);
}

// A company whose board was read this recently isn't read again for its logo.
const RECHECK_MS = 30 * 86_400_000;

// Makes sure a monitored company has a logo: from its website when known, otherwise from what its board page shows
// (the website found there is saved on the company too). Returns the logo's address, or "" when none was found.
export async function ensureMonitoredCompanyLogo(company: CompanyRef, deps: Deps = defaultDeps): Promise<string> {
  if (company.domain) return ensureCompanyLogo(company.name, company.domain, { revalidate: false }).catch(() => "");
  if (company.logoCheckedAt && Date.now() - new Date(company.logoCheckedAt).getTime() < RECHECK_MS) return "";
  const found = await findIdentity(company, deps).catch(() => ({ domain: "", logo: "" }));
  await MonitoredCompany.updateOne(
    { _id: company._id },
    { $set: { logoCheckedAt: new Date(), ...(found.domain ? { domain: found.domain, website: `https://${found.domain}` } : {}) } },
  );
  if (!found.domain && !found.logo) return "";
  return ensureCompanyLogo(company.name, found.domain, { revalidate: false, hint: found.logo }).catch(() => "");
}

// Catches up companies already published without a logo, a few per run until the deadline. Returns how many got one.
export async function fillMissingLogos({ limit = 25, deadline = Infinity, deps = defaultDeps }: { limit?: number; deadline?: number; deps?: Deps } = {}) {
  const published = (await SavedJob.distinct("company", { featured: true })) as string[];
  const haveLogo = new Set((await CompanyLogo.distinct("name")) as string[]);
  const cutoff = new Date(Date.now() - RECHECK_MS);
  const todo = (await MonitoredCompany.find({
    name: { $in: published.filter((n) => !haveLogo.has(n)) },
    $or: [{ logoCheckedAt: { $exists: false } }, { logoCheckedAt: { $lt: cutoff } }],
  })
    .select("name domain careerPageType atsToken logoCheckedAt")
    .limit(limit)
    .lean()) as unknown as CompanyRef[];
  let added = 0;
  for (const company of todo) {
    if (Date.now() > deadline) break;
    // A company with a website but no logo yet is still marked as looked at, so it isn't retried every hour.
    if (company.domain) await MonitoredCompany.updateOne({ _id: company._id }, { $set: { logoCheckedAt: new Date() } });
    if (await ensureMonitoredCompanyLogo(company, deps)) added++;
  }
  if (added) {
    try {
      revalidateTag(COMPANY_LOGOS_TAG, "max");
    } catch {
      // Outside a request (tests, scripts) there's no cache to refresh.
    }
  }
  return { looked: todo.length, added };
}
