import type { Io } from "./io";
import { ReadFailure } from "./io";
import { readJsonLd } from "./jsonld";
import { countryName, decodeEntities, finish, place, postedDate, textOf, type ExtractedJob } from "./normalize";
import type { Reader } from "./ats";

// A company's own career site, read the way search engines read it: the job sitemap named in robots.txt (or
// /sitemap.xml) lists every job page, and each page describes its job with schema.org JobPosting data, as JSON-LD or
// as microdata. The list costs only the sitemap; a job page is opened once, only for a new job worth publishing
// (posted in the last week), and every request goes through the polite fetcher: robots.txt, Crawl-delay, and a
// page every couple of seconds per site. A site behind a bot check is left alone.
//
// The token is the site's host, e.g. "jobs.l3harris.com".

// A job page: a job word in the path, and an id (4+ digits) or a long slug. Search and category pages don't qualify.
const JOB_PATH = /\/(jobs?|careers?|positions?|openings?|vacanc(?:y|ies)|requisitions?|job-details?|postings?)\//i;
const JOB_ID = /\d{4,}|\/[a-z0-9]+(?:-[a-z0-9]+){4,}\/?$/i;
const NOT_JOB = /\/(search|category|categories|location|locations|team|teams|department|departments|benefits|about|life|culture|events?|blog|faq|students?|talent-?community)(\/|$)/i;
// Pages on a company site: a page every 2 seconds, unless robots.txt asks for longer.
const PAGE_INTERVAL_MS = 2_000;
const MAX_SITEMAPS = 25;
const MAX_JOBS = 20_000;
const SAMPLE_PAGES = 3;
const FRESH_MS = 7 * 86_400_000;

export function isJobUrl(url: string) {
  try {
    const u = new URL(url);
    return JOB_PATH.test(u.pathname + "/") && JOB_ID.test(u.pathname) && !NOT_JOB.test(u.pathname);
  } catch {
    return false;
  }
}

// <loc> and <lastmod> of each <url> or <sitemap> entry.
export function sitemapEntries(xml: string): { loc: string; lastmod: string; index: boolean }[] {
  const out: { loc: string; lastmod: string; index: boolean }[] = [];
  for (const m of xml.matchAll(/<(url|sitemap)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const loc = decodeEntities(m[2].match(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/i)?.[1] ?? "");
    if (loc) out.push({ loc, lastmod: m[2].match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i)?.[1] ?? "", index: m[1].toLowerCase() === "sitemap" });
  }
  return out;
}

// A job's id on the site: the path, without a trailing slash or the query.
const idOf = (url: string) => {
  const u = new URL(url);
  return (u.host + u.pathname).replace(/\/+$/, "").toLowerCase();
};

// "Bristol-Senior-Specialist%2C-FPGA-Engineer-PA-19007/1439974200" → a readable stand-in until the page is read.
function titleFromUrl(url: string) {
  const parts = new URL(url).pathname.split("/").filter(Boolean).map((p) => decodeURIComponent(p));
  const words = parts.filter((p) => /[a-z]/i.test(p) && !JOB_PATH.test(`/${p}/`)).sort((a, b) => b.length - a.length)[0] ?? "";
  return words.replace(/[-_+]+/g, " ").replace(/\s+/g, " ").trim();
}

// The job sitemaps a site names, newest-first child sitemaps for an index, and the job pages in them.
async function jobPages(host: string, io: Io, sample: boolean) {
  const origin = `https://${host}`;
  let starts: string[] = [];
  try {
    const robots = await io.text(`${origin}/robots.txt`, { minIntervalMs: PAGE_INTERVAL_MS });
    starts = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]).filter((u) => !/\.gz$/i.test(u));
  } catch {
    // No robots.txt: the usual address below.
  }
  if (!starts.length) starts = [`${origin}/sitemap.xml`];
  const queue = [...new Set(starts)];
  const seen = new Set<string>();
  const pages = new Map<string, { url: string; lastmod: string }>();
  let read = 0;
  let firstError: unknown = null;
  while (queue.length && read < MAX_SITEMAPS && pages.size < MAX_JOBS) {
    const next = queue.shift()!;
    if (seen.has(next)) continue;
    seen.add(next);
    let xml: string;
    try {
      xml = await io.text(next, { minIntervalMs: PAGE_INTERVAL_MS });
      read++;
    } catch (err) {
      firstError ??= err;
      continue;
    }
    const entries = sitemapEntries(xml);
    // An index: job sitemaps first (their names usually say so), newest first.
    const children = entries.filter((e) => e.index && !/\.gz$/i.test(e.loc));
    const jobby = (loc: string) => Number(/job|career|posting|vacanc/i.test(loc.replace(/^https?:\/\/[^/]+/, "")));
    children.sort((a, b) => jobby(b.loc) - jobby(a.loc) || b.lastmod.localeCompare(a.lastmod));
    queue.push(...children.map((c) => c.loc));
    for (const e of entries) if (!e.index && isJobUrl(e.loc) && sameSite(e.loc, host)) pages.set(idOf(e.loc), { url: e.loc, lastmod: e.lastmod });
    if (sample && pages.size >= 50) break;
  }
  if (!read && firstError) throw firstError;
  return [...pages.values()];
}

// The job page may sit on the bare domain or a www. name of the same site.
function sameSite(url: string, host: string) {
  try {
    const h = new URL(url).host.replace(/^www\./, "");
    return h === host.replace(/^www\./, "");
  } catch {
    return false;
  }
}

// What's inside an element, given the page from just after its opening tag: up to its own closing tag, not that of an
// element of the same kind inside it (a description is often a <span> full of <span>s).
function insideOf(html: string, tag: string) {
  let depth = 1;
  let first = -1;
  for (const m of html.matchAll(new RegExp(`<(/?)${tag}\\b[^>]*?(/?)>`, "gi"))) {
    if (m[1]) {
      if (first < 0) first = m.index;
      if (--depth === 0) return html.slice(0, m.index);
    } else if (!m[2]) depth++;
  }
  // Never closed properly: up to the first closing tag, rather than the rest of the page.
  return first < 0 ? "" : html.slice(0, first);
}

// schema.org JobPosting written as microdata (itemprop attributes), as some career-site platforms do.
export function readMicrodata(html: string, pageUrl: string): ExtractedJob | null {
  const start = html.search(/itemtype=["']https?:\/\/schema\.org\/JobPosting["']/i);
  if (start < 0) return null;
  const scope = html.slice(start);
  const prop = (name: string) => {
    const re = new RegExp(`<([a-z0-9]+)[^>]*itemprop=["']${name}["'][^>]*>`, "i");
    const m = scope.match(re);
    if (!m) return "";
    const content = m[0].match(/\bcontent=["']([^"']*)["']/i)?.[1];
    if (content != null) return decodeEntities(content);
    return insideOf(scope.slice((m.index ?? 0) + m[0].length), m[1]);
  };
  const title = textOf(prop("title"), 300);
  if (!title) return null;
  const location = place(prop("addressLocality"), prop("addressRegion"), countryName(prop("addressCountry")));
  return finish({
    externalId: idOf(pageUrl),
    title,
    url: pageUrl,
    locations: location ? [location] : [],
    remote: /telecommute/i.test(prop("jobLocationType")),
    department: "",
    employmentType: textOf(prop("employmentType"), 100),
    postedAt: postedDate(prop("datePosted")),
    description: textOf(prop("description")),
    salary: "",
  });
}

// What a job page says about its job: JSON-LD first, then microdata.
export function readJobPage(html: string, pageUrl: string): ExtractedJob | null {
  return readJsonLd(html, pageUrl)[0] ?? readMicrodata(html, pageUrl);
}

async function describePage(url: string, io: Io): Promise<Partial<ExtractedJob>> {
  const html = await io.text(url, { minIntervalMs: PAGE_INTERVAL_MS });
  const job = readJobPage(html, url);
  if (!job) return {};
  const { externalId: _id, url: _url, ...rest } = job;
  void _id;
  void _url;
  // Keep what the page knows; a blank field leaves the list's guess in place.
  return Object.fromEntries(Object.entries(rest).filter(([, v]) => (Array.isArray(v) ? v.length : v))) as Partial<ExtractedJob>;
}

export const sitemapReader: Reader = {
  async list(token, io, opts) {
    const host = token.toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const pages = await jobPages(host, io, Boolean(opts?.sample));
    if (!pages.length) throw new ReadFailure("parse_error", `${host} lists no job pages in its sitemap.`);
    // Newest first, by the sitemap's own date.
    pages.sort((a, b) => b.lastmod.localeCompare(a.lastmod));
    // Some sites stamp every page with the day the sitemap was made: when nearly all look new, the dates say nothing
    // about posting, so the jobs are left undated (a site's first read then publishes none of them; later, only pages
    // that appear are new, and each page's own date is checked before it's published).
    const recent = pages.filter((p) => (postedDate(p.lastmod)?.getTime() ?? 0) > Date.now() - FRESH_MS).length;
    const datesMean = pages.length < 20 || recent < pages.length * 0.8;
    const jobs = pages.map((p) =>
      finish({
        externalId: idOf(p.url),
        title: titleFromUrl(p.url),
        url: p.url,
        locations: [],
        remote: false,
        department: "",
        employmentType: "",
        // The page's own date replaces this when it's read; until then the sitemap's says how new the job is.
        postedAt: datesMean ? postedDate(p.lastmod) : null,
        description: "",
        salary: "",
      })
    );
    if (!opts?.sample) return { complete: true, jobs };
    // Finding new companies: read a few pages, to see that they really describe jobs, and where.
    const read: ExtractedJob[] = [];
    for (const job of jobs.slice(0, SAMPLE_PAGES)) {
      const more = await describePage(job.url, io).catch(() => ({}));
      if ("title" in more) read.push({ ...job, ...more });
    }
    return { complete: false, jobs: read };
  },
  async describe(job, _token, io) {
    return describePage(job.url, io);
  },
};
