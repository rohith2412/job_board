// The sitemap. While it fits in one file (Vercel refuses a response over 4.5 MB, which is reached well before
// Google's 50,000 links), /sitemap.xml itself lists every page and job: the file submitted to Search Console. Past
// that it becomes an index naming the files: /sitemaps/pages.xml for everything but jobs, and /sitemaps/jobs-<n>.xml for each 22,000 jobs,
// oldest first so a file's contents stay put as new jobs arrive. Those files are always served.
import type { MetadataRoute } from "next";
import { getCompanySummaries, getLastJobAdded, getPlaces, getRoleCounts, getRolePlaceCounts, getSitemapJobCount, getSitemapJobs, SITEMAP_CHUNK } from "@/lib/data";
import { MIN_COMBO_JOBS, MIN_LIST_JOBS } from "@/lib/job-lists";
import { companyRows, letterPath, lettersWith } from "@/lib/company-list";
import { getSalaries } from "@/lib/salaries";
import { slugifyCompany } from "@/lib/utils";
import { getAllPosts } from "@/lib/blog";
import { getIndexablePosts, getIndexableTopics, postUrl, profileUrl, topicUrl, SITE_URL } from "@/lib/post-seo";

type Entry = MetadataRoute.Sitemap[number];

// About 145 bytes a link, so under 4 MB.
const MAX_LINKS = 26_000;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function urlset(entries: Entry[]) {
  const body = entries
    .map((e) => {
      const lastmod = e.lastModified ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : "";
      const freq = e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : "";
      const priority = e.priority !== undefined ? `<priority>${e.priority}</priority>` : "";
      return `<url><loc>${esc(e.url)}</loc>${lastmod}${freq}${priority}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function sitemapIndex(files: string[], changed: Date) {
  const body = files.map((f) => `<sitemap><loc>${SITE_URL}/sitemaps/${f}</loc><lastmod>${changed.toISOString()}</lastmod></sitemap>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

// The files /sitemap.xml names once everything no longer fits in it; null while it does.
export function sitemapFiles(pageLinks: number, jobs: number): string[] | null {
  if (jobs <= SITEMAP_CHUNK && pageLinks + jobs <= MAX_LINKS) return null;
  return ["pages.xml", ...Array.from({ length: Math.ceil(jobs / SITEMAP_CHUNK) }, (_, i) => `jobs-${i}.xml`)];
}

export async function sitemapXml() {
  const [pages, jobs, changed] = await Promise.all([pageEntries(), getSitemapJobCount(), getLastJobAdded()]);
  const files = sitemapFiles(pages.length, jobs);
  return files ? sitemapIndex(files, new Date(changed ?? Date.now())) : urlset([...pages, ...(await jobEntries(0))]);
}

// One file the index names, or null for one that doesn't exist.
export async function sitemapFileXml(file: string) {
  if (file === "pages.xml") return urlset(await pageEntries());
  const m = file.match(/^jobs-(\d{1,4})\.xml$/);
  if (!m) return null;
  const entries = await jobEntries(Number(m[1]));
  return entries.length || m[1] === "0" ? urlset(entries) : null;
}

export async function jobEntries(chunk: number): Promise<Entry[]> {
  return (await getSitemapJobs(chunk)).map((job) => ({
    url: `https://www.reblet.com/jobs/${job.slug}`,
    lastModified: new Date(job.added),
    // No changefreq or priority: Google ignores both, and on every job they're a third of the file.
  }));
}

// Everything but the jobs. Dates are when a page last gained something; pages with no such date carry none, since
// Google stops trusting dates that always say "today".
export async function pageEntries(): Promise<Entry[]> {
  const [companies, places, roles, combos, posts, topics, changed, { salaries }] = await Promise.all([getCompanySummaries(), getPlaces(), getRoleCounts(), getRolePlaceCounts(), getIndexablePosts(), getIndexableTopics(), getLastJobAdded(), getSalaries()]);
  const page = (path: string, newest?: string): Entry => ({ url: `${SITE_URL}${path}`, ...(newest && { lastModified: new Date(newest) }) });
  const newest = changed ?? undefined;

  const staticPages: Entry[] = [
    page("/", newest),
    page("/jobs", newest),
    page("/feed", posts[0]?.lastModified),
    ...["/jobs/internships", "/jobs/new-grad", "/jobs/remote", "/jobs/roles", "/jobs/in", "/companies", "/salaries", "/hiring-report"].map((p) => page(p, newest)),
    ...["/employers", "/blog", "/about", "/contact"].map((p) => page(p)),
  ];

  // Only lists with enough jobs; the rest ask to stay out of search until they have more.
  const listPages: Entry[] = [
    ...salaries.find.roles.map((r) => page(`/salaries/${r.slug}`, salaries.asOf)),
    ...roles.filter((r) => r.jobs >= MIN_LIST_JOBS).map((r) => page(`/jobs/roles/${r.slug}`, r.newest)),
    ...places.filter((p) => p.jobs >= MIN_LIST_JOBS).map((p) => page(`/jobs/in/${p.slug}`, p.newest)),
    ...combos.filter((c) => c.jobs >= MIN_COMBO_JOBS).map((c) => page(`/jobs/roles/${c.slug}/${c.place}`, c.newest)),
  ];

  const rows = companyRows(companies);
  const newestBySlug = new Map<string, string>();
  for (const c of companies) {
    const slug = slugifyCompany(c.company);
    if (c.newest && !newestBySlug.has(slug)) newestBySlug.set(slug, c.newest);
  }
  const companyPages: Entry[] = [...lettersWith(rows).map((l) => page(letterPath(l), newest)), ...rows.map((c) => page(`/companies/${c.slug}`, newestBySlug.get(c.slug)))];

  const blogPages: MetadataRoute.Sitemap = getAllPosts().map((post) => ({
    url: `https://www.reblet.com/blog/${post.slug}`,
    lastModified: new Date(post.date),
    changeFrequency: "monthly" as const,
    priority: 0.5,
  }));

  // Community posts from real people with something worth reading (see isIndexablePost), the topics
  // they're filed under, and the profiles of the people who wrote them.
  const topicPages: MetadataRoute.Sitemap = topics.map((t) => ({
    url: topicUrl(t.value),
    lastModified: new Date(t.lastModified),
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  const postPages: MetadataRoute.Sitemap = posts.map((p) => ({
    url: postUrl(p.id),
    lastModified: new Date(p.lastModified),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  // Posts are newest first, so the first one seen per author is their latest.
  const latestByAuthor = new Map<string, string>();
  for (const p of posts) if (!latestByAuthor.has(p.author)) latestByAuthor.set(p.author, p.lastModified);
  const profilePages: MetadataRoute.Sitemap = [...latestByAuthor].map(([id, lastModified]) => ({
    url: profileUrl(id),
    lastModified: new Date(lastModified),
    changeFrequency: "weekly" as const,
    priority: 0.4,
  }));

  return [...staticPages, ...topicPages, ...postPages, ...profilePages, ...listPages, ...companyPages, ...blogPages];
}
