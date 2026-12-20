// The sitemap. While it fits in one file (Vercel refuses a response over 4.5 MB, which is reached well before
// Google's 50,000 links), /sitemap.xml itself lists every page and job: the file submitted to Search Console. Past
// that it becomes an index naming the files: /sitemaps/pages.xml for everything but jobs, and /sitemaps/jobs-<n>.xml for each 22,000 jobs,
// oldest first so a file's contents stay put as new jobs arrive. Those files are always served.
import type { MetadataRoute } from "next";
import { getCompanySummaries, getJobFilterOptions, getSitemapJobCount, getSitemapJobs, SITEMAP_CHUNK } from "@/lib/data";
import { slugifyCompany } from "@/lib/utils";
import { getAllPosts } from "@/lib/blog";
import { getIndexablePosts, getIndexableTopics, postUrl, profileUrl, topicUrl, SITE_URL } from "@/lib/post-seo";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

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

export function sitemapIndex(files: string[], now = new Date()) {
  const body = files.map((f) => `<sitemap><loc>${SITE_URL}/sitemaps/${f}</loc><lastmod>${now.toISOString()}</lastmod></sitemap>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

// The files /sitemap.xml names once everything no longer fits in it; null while it does.
export function sitemapFiles(pageLinks: number, jobs: number): string[] | null {
  if (jobs <= SITEMAP_CHUNK && pageLinks + jobs <= MAX_LINKS) return null;
  return ["pages.xml", ...Array.from({ length: Math.ceil(jobs / SITEMAP_CHUNK) }, (_, i) => `jobs-${i}.xml`)];
}

export async function sitemapXml() {
  const [pages, jobs] = await Promise.all([pageEntries(), getSitemapJobCount()]);
  const files = sitemapFiles(pages.length, jobs);
  return files ? sitemapIndex(files) : urlset([...pages, ...(await jobEntries(0))]);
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
    lastModified: job.createdAt ? new Date(job.createdAt) : new Date(),
    // No changefreq or priority: Google ignores both, and on every job they're a third of the file.
  }));
}

// Everything but the jobs.
export async function pageEntries(): Promise<Entry[]> {
  const [companySummaries, filterOptions, posts, topics] = await Promise.all([
    getCompanySummaries(),
    getJobFilterOptions(),
    getIndexablePosts(),
    getIndexableTopics(),
  ]);

  const companies = companySummaries.map((c) => c.company);

  const staticPages: MetadataRoute.Sitemap = [
    // reblet.com redirects to the feed, so the feed is the home page search engines should list.
    {
      url: `${SITE_URL}/feed`,
      lastModified: posts[0] ? new Date(posts[0].lastModified) : new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    // /jobs itself needs sign-in, so it isn't listed; each job and the internship, new-grad, remote and city lists are.
    {
      url: "https://www.reblet.com/companies",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: "https://www.reblet.com/employers",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: "https://www.reblet.com/hiring-report",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: "https://www.reblet.com/jobs/internships",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: "https://www.reblet.com/jobs/new-grad",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: "https://www.reblet.com/jobs/remote",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: "https://www.reblet.com/blog",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: "https://www.reblet.com/about",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: "https://www.reblet.com/contact",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const companyPages: MetadataRoute.Sitemap = companies.map(
    (company: string) => ({
      url: `https://www.reblet.com/companies/${slugifyCompany(company)}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })
  );

  const seenCitySlugs = new Set<string>();
  const locationPages: MetadataRoute.Sitemap = [];
  for (const location of filterOptions.locations) {
    const city = location.replace(/\s*\(.*?\)\s*/g, "").split(",")[0].trim();
    const cs = slugify(city);
    if (!cs || cs === "remote" || seenCitySlugs.has(cs)) continue;
    seenCitySlugs.add(cs);
    locationPages.push({
      url: `https://www.reblet.com/jobs/in/${cs}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.6,
    });
    if (locationPages.length >= 50) break;
  }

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

  return [...staticPages, ...topicPages, ...postPages, ...profilePages, ...companyPages, ...locationPages, ...blogPages];
}
