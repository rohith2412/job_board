import { describe, expect, it } from "vitest";
import type { Io } from "../extract/io";
import { isJobUrl, readJobPage, sitemapEntries, sitemapReader } from "../extract/sitemap";

const day = 86_400_000;
const iso = (msAgo: number) => new Date(Date.now() - msAgo).toISOString().slice(0, 10);

// A site as the crawler sees it: each address answers with its text, anything else is a 404.
function site(pages: Record<string, string>): Io & { asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    stats: { requests: 0, bytes: 0, ms: 0 },
    async text(url: string) {
      asked.push(url);
      if (url in pages) return pages[url];
      throw Object.assign(new Error("The page is gone (404)."), { outcome: "not_found" });
    },
    async json() {
      throw new Error("not used");
    },
  };
}

const JOB_PAGE = `<html><body><div itemscope itemtype="http://schema.org/JobPosting">
  <span itemprop="jobLocation" itemscope itemtype="http://schema.org/Place"><span itemprop="address" itemscope itemtype="http://schema.org/PostalAddress">
  <meta itemprop="addressLocality" content="Bristol"><meta itemprop="addressRegion" content="PA"><meta itemprop="addressCountry" content="US"></span></span>
  <meta itemprop="datePosted" content="${new Date(Date.now() - 2 * day).toUTCString()}">
  <h1 itemprop="title" class="x">Senior FPGA Engineer</h1>
  <div itemprop="description"><p>Build radios.</p></div></div></body></html>`;

describe("job pages", () => {
  it("tells a job page from a search, category or other page", () => {
    expect(isJobUrl("https://jobs.l3harris.com/job/Bristol-Senior-FPGA-Engineer-PA-19007/1439974200/")).toBe(true);
    expect(isJobUrl("https://careers.acme.com/jobs/senior-data-engineer-remote-us-team")).toBe(true);
    expect(isJobUrl("https://careers.acme.com/jobs/")).toBe(false);
    expect(isJobUrl("https://careers.acme.com/jobs/search/12345")).toBe(false);
    expect(isJobUrl("https://acme.com/about/12345")).toBe(false);
  });

  it("reads a job written as schema.org microdata", () => {
    const job = readJobPage(JOB_PAGE, "https://jobs.l3harris.com/job/x/1439974200/")!;
    expect(job).toMatchObject({ title: "Senior FPGA Engineer", locations: ["Bristol, PA, United States"], description: "Build radios." });
    expect(job.postedAt!.getTime()).toBeGreaterThan(Date.now() - 3 * day);
  });

  it("reads the whole description when it's made of nested elements of the same kind", () => {
    const page = (inside: string) => `<div itemtype="http://schema.org/JobPosting"><h1 itemprop="title">Engineer</h1><span class="d" itemprop="description">${inside}</span><footer><span>Not the job</span></footer></div>`;
    const read = (inside: string) => readJobPage(page(inside), "https://jobs.acme.com/job/x/1/")!.description;
    expect(read(`<span><b>Job Title:</b> Engineer</span><p><span>Build <span>radios</span>.</span></p><p>Test them.</p>`)).toMatch(/^Job Title: Engineer\s*Build radios\.\s*Test them\.$/);
    // A page that never closes its elements properly: not the whole rest of the page.
    expect(read(`Build radios.</span><span><span>`)).toBe("Build radios.");
  });

  it("reads a sitemap and a sitemap index", () => {
    const xml = `<sitemapindex><sitemap><loc>https://a.com/jobs.xml</loc><lastmod>2026-12-20</lastmod></sitemap></sitemapindex>
      <urlset><url><loc><![CDATA[https://a.com/job/x/123456]]></loc><lastmod>2026-12-19</lastmod></url></urlset>`;
    expect(sitemapEntries(xml)).toEqual([
      { loc: "https://a.com/jobs.xml", lastmod: "2026-12-20", index: true },
      { loc: "https://a.com/job/x/123456", lastmod: "2026-12-19", index: false },
    ]);
  });
});

describe("the career-site reader", () => {
  const robots = "User-agent: *\nDisallow: /apply/\nSitemap: https://jobs.acme.com/sitemap_index.xml\n";
  const index = `<sitemapindex><sitemap><loc>https://jobs.acme.com/pages.xml</loc></sitemap><sitemap><loc>https://jobs.acme.com/jobs.xml</loc></sitemap></sitemapindex>`;
  const urls = (n: number, age: (i: number) => number) =>
    `<urlset>${Array.from({ length: n }, (_, i) => `<url><loc>https://jobs.acme.com/job/role-${i}/${100000 + i}/</loc><lastmod>${iso(age(i))}</lastmod></url>`).join("")}<url><loc>https://jobs.acme.com/about/</loc></url></urlset>`;

  it("lists every job page from the sitemaps robots.txt names, dated by the sitemap", async () => {
    const io = site({
      "https://jobs.acme.com/robots.txt": robots,
      "https://jobs.acme.com/sitemap_index.xml": index,
      "https://jobs.acme.com/jobs.xml": urls(30, (i) => (i < 5 ? day : 40 * day)),
      "https://jobs.acme.com/pages.xml": "<urlset></urlset>",
    });
    const { jobs, complete } = await sitemapReader.list("jobs.acme.com", io);
    expect(complete).toBe(true);
    expect(jobs).toHaveLength(30);
    expect(jobs.filter((j) => j.postedAt && j.postedAt.getTime() > Date.now() - 7 * day)).toHaveLength(5);
    // The job sitemap is read before the other one.
    expect(io.asked.indexOf("https://jobs.acme.com/jobs.xml")).toBeLessThan(io.asked.indexOf("https://jobs.acme.com/pages.xml"));
  });

  it("leaves jobs undated when the sitemap stamps every page as new", async () => {
    const io = site({ "https://jobs.acme.com/robots.txt": robots, "https://jobs.acme.com/sitemap_index.xml": urls(30, () => day) });
    const { jobs } = await sitemapReader.list("jobs.acme.com", io);
    expect(jobs.every((j) => j.postedAt === null)).toBe(true);
  });

  it("reads a few job pages when checking a new site, and the page fills in a job", async () => {
    const pages: Record<string, string> = { "https://jobs.acme.com/sitemap.xml": urls(4, () => day) };
    for (let i = 0; i < 4; i++) pages[`https://jobs.acme.com/job/role-${i}/${100000 + i}/`] = JOB_PAGE;
    const sample = await sitemapReader.list("jobs.acme.com", site(pages), { sample: true });
    expect(sample.jobs).toHaveLength(3);
    expect(sample.jobs[0]).toMatchObject({ title: "Senior FPGA Engineer", locations: ["Bristol, PA, United States"] });

    const more = await sitemapReader.describe!(sample.jobs[0], "jobs.acme.com", site(pages));
    expect(more).toMatchObject({ title: "Senior FPGA Engineer", description: "Build radios." });
  });

  it("says so when a site lists no job pages", async () => {
    await expect(sitemapReader.list("acme.com", site({ "https://acme.com/sitemap.xml": "<urlset><url><loc>https://acme.com/about</loc></url></urlset>" }))).rejects.toThrow(/no job pages/);
  });
});
