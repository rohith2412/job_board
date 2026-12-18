import type { MetadataRoute } from "next";
import { getCompanySummaries, getJobFilterOptions, getSitemapJobs } from "@/lib/data";
import { slugifyCompany } from "@/lib/utils";
import { getAllPosts } from "@/lib/blog";
import { getIndexablePosts, getIndexableTopics, postUrl, profileUrl, topicUrl, SITE_URL } from "@/lib/post-seo";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [jobs, companySummaries, filterOptions, posts, topics] = await Promise.all([
    getSitemapJobs(),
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

  const jobPages: MetadataRoute.Sitemap = jobs.map(
    (job: { slug: string; createdAt?: string }) => ({
      url: `https://www.reblet.com/jobs/${job.slug}`,
      lastModified: job.createdAt ? new Date(job.createdAt) : new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })
  );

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

  return [...staticPages, ...topicPages, ...postPages, ...profilePages, ...jobPages, ...companyPages, ...locationPages, ...blogPages];
}
