import { describe, expect, it } from "vitest";
import { sitemapFiles, sitemapIndex, urlset } from "./sitemap";

describe("sitemap", () => {
  it("stays one file while every link fits, then names a file per 22,000 jobs", () => {
    expect(sitemapFiles(3_000, 16_000)).toBeNull();
    expect(sitemapFiles(3_000, 22_000)).toBeNull();
    expect(sitemapFiles(3_000, 22_001)).toEqual(["pages.xml", "jobs-0.xml", "jobs-1.xml"]);
    expect(sitemapFiles(12_000, 21_000)).toEqual(["pages.xml", "jobs-0.xml"]);
    expect(sitemapFiles(3_000, 100_000)).toEqual(["pages.xml", "jobs-0.xml", "jobs-1.xml", "jobs-2.xml", "jobs-3.xml", "jobs-4.xml"]);
  });

  it("keeps the largest file under Vercel's 4.5 MB response limit", () => {
    // Job addresses average 48 characters after /jobs/; 60 leaves room.
    const links = Array.from({ length: 26_000 }, (_, i) => ({ url: `https://www.reblet.com/jobs/${String(i).padStart(60, "x")}`, lastModified: new Date() }));
    expect(Buffer.byteLength(urlset(links))).toBeLessThan(4_500_000);
  });

  it("writes links and an index search engines read", () => {
    const xml = urlset([{ url: "https://www.reblet.com/jobs/a&b", lastModified: new Date("2026-12-01T00:00:00Z"), changeFrequency: "weekly", priority: 0.7 }]);
    expect(xml).toContain("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">");
    expect(xml).toContain("<url><loc>https://www.reblet.com/jobs/a&amp;b</loc><lastmod>2026-12-01T00:00:00.000Z</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>");
    const index = sitemapIndex(["pages.xml", "jobs-0.xml"], new Date("2026-12-20T00:00:00Z"));
    expect(index).toContain("<sitemap><loc>https://www.reblet.com/sitemaps/jobs-0.xml</loc><lastmod>2026-12-20T00:00:00.000Z</lastmod></sitemap>");
  });
});
