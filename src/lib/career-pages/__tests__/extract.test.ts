import { beforeEach, describe, expect, it } from "vitest";
import { extractJobs } from "../extract";
import { READERS, workdayPostedOn } from "../extract/ats";
import { makeIo } from "../extract/io";
import { detectEmbedded } from "../extract/embedded";
import { readJsonLd } from "../extract/jsonld";
import { cleanTitle, experienceType, inRegion, locationLabel, salaryText, textOf, tidyPlace } from "../extract/normalize";
import { resetHostSpacing } from "../fetcher";
import { clearRobotsCache } from "../robots";
import { fakeDeps, html, json } from "./fakes";

beforeEach(() => {
  clearRobotsCache();
  resetHostSpacing();
});

const company = (over: Record<string, unknown>) => ({
  careerPageUrl: "https://acme.io/careers",
  careerPageType: "unknown" as const,
  atsToken: "",
  scrapingMethod: "auto" as const,
  etag: "",
  lastModified: "",
  contentHash: "",
  ...over,
});

describe("normalize", () => {
  it("turns HTML and its codes into plain text, also when a board escapes them twice", () => {
    expect(textOf("&lt;p&gt;Build &amp;mdash; and ship&amp;nbsp;it&amp;rsquo;s &amp;eacute;lan &amp;Uuml;ber&lt;/p&gt;&lt;ul&gt;&lt;li&gt;R&amp;amp;D&lt;/li&gt;&lt;/ul&gt;")).toBe("Build — and ship it’s élan Über\n• R&D");
    expect(textOf("<p>Caf&eacute; &#8217;til late &#x1F680; AT&T; &bogus;</p>")).toBe("Café ’til late 🚀 AT&T; &bogus;");
  });

  it("cleans titles", () => {
    expect(cleanTitle("  Software Engineer (m/f/d) ")).toBe("Software Engineer");
    expect(cleanTitle("Data &amp; ML Engineer (all genders)")).toBe("Data & ML Engineer");
  });

  it("keeps jobs open to the US or Canada", () => {
    expect(inRegion({ locations: ["Toronto, ON"], remote: false })).toBe(true);
    expect(inRegion({ locations: ["Berlin, Germany", "New York, NY"], remote: false })).toBe(true);
    expect(inRegion({ locations: ["Paris, France"], remote: true })).toBe(false);
    expect(inRegion({ locations: [], remote: true })).toBe(true);
    expect(inRegion({ locations: [], remote: false })).toBe(false);
    expect(inRegion({ locations: ["Remote"], remote: true, title: "Python Engineer - EMEA Remote" })).toBe(false);
    expect(inRegion({ locations: ["Remote"], remote: true, title: "Engineer - US Remote" })).toBe(true);
  });

  it("labels places, US and Canada first", () => {
    expect(locationLabel({ locations: ["London", "Austin, TX", "Vancouver, BC", "Seattle, WA"], remote: false })).toBe("Austin, TX; Vancouver, BC; Seattle, WA");
    expect(locationLabel({ locations: ["Remote - US"], remote: true })).toBe("Remote - US");
  });

  it("tidies coded places", () => {
    expect(tidyPlace("US-CA-Menlo Park")).toBe("Menlo Park, CA");
    expect(tidyPlace("CA-ON-Toronto")).toBe("Toronto, ON");
    expect(tidyPlace("USA - New York, NY")).toBe("New York, NY");
    expect(tidyPlace("Berlin")).toBe("Berlin");
    expect(inRegion({ locations: [tidyPlace("US-CA-Menlo Park")], remote: false })).toBe(true);
  });

  it("maps job types and pay", () => {
    expect(experienceType("", "Software Engineering Intern")).toBe("Internship");
    expect(experienceType("Contract", "Designer")).toBe("Contract");
    expect(experienceType("Part-time", "Barista")).toBe("Part-time");
    expect(experienceType("FullTime", "Engineer")).toBe("Full-time");
    expect(salaryText(120000, 150000, "USD", "YEAR")).toBe("$120,000–$150,000 per year");
    expect(salaryText(40, null, "CAD", "HOUR")).toBe("CA$40 per hour");
  });

  it("reads Workday's posted-on words", () => {
    const now = Date.parse("2026-12-13T12:00:00Z");
    expect(workdayPostedOn("Posted Today", now)?.getTime()).toBe(now);
    expect(workdayPostedOn("Posted 3 Days Ago", now)?.getTime()).toBe(now - 3 * 86_400_000);
    expect(workdayPostedOn("Posted 30+ Days Ago", now)).toBeNull();
  });
});

describe("readJsonLd", () => {
  it("reads JobPosting data, including in @graph", () => {
    const page = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"Acme"},
      {"@type":"JobPosting","title":"Backend Engineer","url":"/jobs/1","identifier":{"value":"J1"},"datePosted":"2026-12-01",
       "employmentType":"FULL_TIME","jobLocation":{"@type":"Place","address":{"addressLocality":"Austin","addressRegion":"TX","addressCountry":"US"}},
       "baseSalary":{"currency":"USD","value":{"minValue":100000,"maxValue":140000,"unitText":"YEAR"}},"description":"<p>Build things</p>"}]}</script>
      <script type="application/ld+json">[{"@type":"JobPosting","title":"Remote SRE","jobLocationType":"TELECOMMUTE","applicantLocationRequirements":{"@type":"Country","name":"USA"}}]</script>
      <script type="application/ld+json">{broken</script>`;
    const jobs = readJsonLd(page, "https://acme.io/careers");
    expect(jobs).toHaveLength(2);
    expect(jobs[0]).toMatchObject({ externalId: "J1", title: "Backend Engineer", url: "https://acme.io/jobs/1", locations: ["Austin, TX, United States"], salary: "$100,000–$140,000 per year", description: "Build things" });
    expect(jobs[1]).toMatchObject({ title: "Remote SRE", remote: true, locations: ["Remote, United States"] });
    expect(inRegion(jobs[1])).toBe(true);
  });
});

describe("detectEmbedded", () => {
  it("finds the job board a company page uses", () => {
    expect(detectEmbedded(`<script src="https://boards.greenhouse.io/embed/job_board/js?for=acme"></script><div id="grnhse_app"></div>`)).toEqual({ type: "greenhouse", token: "acme" });
    expect(detectEmbedded(`<a href="https://jobs.lever.co/acme/123">Apply</a><a href="https://jobs.lever.co/acme/456">Apply</a><a href="https://jobs.ashbyhq.com/other">x</a>`)).toEqual({ type: "lever", token: "acme" });
    expect(detectEmbedded(`<a href="https://acme.wd1.myworkdayjobs.com/en-US/External/job/X">Jobs</a>`)).toEqual({ type: "workday", token: "acme.wd1/External" });
    expect(detectEmbedded("<p>We're hiring! Email us.</p>")).toBeNull();
  });
});

describe("extractJobs", () => {
  it("reads a Greenhouse board and fetches a description on request", async () => {
    const { deps } = fakeDeps({
      "https://boards-api.greenhouse.io/v1/boards/acme/jobs": () =>
        json({ jobs: [{ id: 1, title: "Engineer", location: { name: "Remote - US" }, absolute_url: "https://job-boards.greenhouse.io/acme/jobs/1", first_published: "2026-12-10T00:00:00Z" }] }),
      "https://boards-api.greenhouse.io/v1/boards/acme/jobs/1": () => json({ content: "&lt;p&gt;Hello &amp;amp; welcome&lt;/p&gt;" }),
    });
    const x = await extractJobs(company({ careerPageType: "greenhouse", atsToken: "acme" }), deps);
    expect(x).toMatchObject({ outcome: "ok", method: "ats_api", complete: true, changed: true });
    expect(x.jobs?.[0]).toMatchObject({ externalId: "1", title: "Engineer", remote: true });
    expect((await x.describe(x.jobs![0])).description).toBe("Hello & welcome");
  });

  it("reads Lever, Ashby, Workable, Recruitee, BambooHR and Personio feeds", async () => {
    const { deps } = fakeDeps({
      "https://api.lever.co/v0/postings/acme?mode=json": () => json([{ id: "l1", text: "Designer", categories: { location: "Toronto", commitment: "Full-time" }, hostedUrl: "https://jobs.lever.co/acme/l1", createdAt: 1765000000000, descriptionPlain: "Design" }]),
      "https://api.ashbyhq.com/posting-api/job-board/acme?includeCompensation=true": () => json({ jobs: [{ id: "a1", title: "PM", location: "NYC", jobUrl: "https://jobs.ashbyhq.com/acme/a1" }, { id: "a2", title: "Hidden", jobUrl: "x", isListed: false }] }),
      "https://apply.workable.com/api/v1/widget/accounts/acme": () => json({ jobs: [{ title: "Analyst", shortcode: "W1", url: "https://apply.workable.com/j/W1", city: "Denver", state: "Colorado", country: "United States" }] }),
      "https://acme.recruitee.com/api/offers/": () => json({ offers: [{ id: 7, title: "Ops", careers_url: "https://acme.recruitee.com/o/ops", city: "Austin", country: "United States", description: "<p>Run ops</p>" }] }),
      "https://acme.bamboohr.com/careers/list": () => json({ result: [{ id: 5, jobOpeningName: "Nurse", atsLocation: { city: "Calgary", province: "Alberta", country: "Canada" } }] }),
      "https://acme.jobs.personio.de/xml?language=en": () =>
        new Response(`<?xml version="1.0"?><workzag-jobs><position><id>9</id><office>Berlin</office><additionalOffices><office>Toronto</office></additionalOffices><name>Sales (m/f/d)</name><createdAt>2026-12-03T10:00:00+00:00</createdAt><jobDescriptions><jobDescription><name>About</name><value><![CDATA[<p>Sell</p>]]></value></jobDescription></jobDescriptions></position></workzag-jobs>`, { headers: { "content-type": "application/xml" } }),
    });
    const read = async (careerPageType: string) => (await extractJobs(company({ careerPageType, atsToken: "acme" }), deps)).jobs ?? [];
    expect((await read("lever"))[0]).toMatchObject({ externalId: "l1", locations: ["Toronto"], employmentType: "Full-time", description: "Design" });
    expect((await read("ashby")).map((j) => j.externalId)).toEqual(["a1"]);
    expect((await read("workable"))[0]).toMatchObject({ externalId: "W1", locations: ["Denver, Colorado, United States"] });
    expect((await read("recruitee"))[0]).toMatchObject({ externalId: "7", description: "Run ops" });
    expect((await read("bamboohr"))[0]).toMatchObject({ url: "https://acme.bamboohr.com/careers/5", locations: ["Calgary, Alberta, Canada"] });
    expect((await read("personio"))[0]).toMatchObject({ externalId: "9", title: "Sales", locations: ["Berlin", "Toronto"], description: "About\nSell" });
  });

  it("reads a Personio job's description in the company's own language when there's none in English", async () => {
    const xml = (parts: string) => new Response(`<workzag-jobs><position><id>9</id><office>Berlin</office><name>Sales</name><jobDescriptions>${parts}</jobDescriptions></position></workzag-jobs>`, { headers: { "content-type": "application/xml" } });
    const { deps } = fakeDeps({
      "https://acme.jobs.personio.de/xml?language=en": () => xml(""),
      "https://acme.jobs.personio.de/xml": () => xml("<jobDescription><name>Aufgaben</name><value><![CDATA[<p>Verkaufen</p>]]></value></jobDescription>"),
    });
    expect((await extractJobs(company({ careerPageType: "personio", atsToken: "acme" }), deps)).jobs).toMatchObject([{ title: "Sales", description: "Aufgaben\nVerkaufen" }]);
  });

  it("reads every description of a Greenhouse or Workable board in one request", async () => {
    const { deps, calls } = fakeDeps({
      "https://boards-api.greenhouse.io/v1/boards/acme/jobs?content=true": () => json({ jobs: [{ id: 1, content: "&lt;p&gt;Build&lt;/p&gt;" }, { id: 2 }] }),
      "https://apply.workable.com/api/v1/widget/accounts/acme?details=true": () => json({ jobs: [{ shortcode: "W1", description: "<p>Analyse</p>" }] }),
    });
    const io = makeIo(deps);
    expect(await READERS.greenhouse!.describeAll!("acme", io)).toEqual([{ externalId: "1", description: "Build" }, { externalId: "2", description: "" }]);
    expect(await READERS.workable!.describeAll!("acme", io)).toEqual([{ externalId: "W1", description: "Analyse" }]);
    expect(calls.filter((c) => !c.url.endsWith("robots.txt"))).toHaveLength(2);
  });

  it("pages through Workday and reads places from the job page", async () => {
    const page = (n: number, from: number) => Array.from({ length: n }, (_, i) => ({ title: `Role ${from + i}`, externalPath: `/job/x/Role_${from + i}`, locationsText: "2 Locations", bulletFields: [`R${from + i}`], postedOn: "Posted Today" }));
    const { deps, calls } = fakeDeps({
      "https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/Ext/jobs": ({ body }) => {
        const offset = JSON.parse(body ?? "{}").offset;
        return json(offset === 0 ? { total: 25, jobPostings: page(20, 0) } : { total: 0, jobPostings: page(5, 20) });
      },
      "https://acme.wd1.myworkdayjobs.com/wday/cxs/acme/Ext/job/x/Role_0": () => json({ jobPostingInfo: { jobDescription: "<p>Do it</p>", location: "Austin, TX", additionalLocations: ["Toronto, ON"] } }),
    });
    const x = await extractJobs(company({ careerPageType: "workday", atsToken: "acme.wd1/Ext" }), deps);
    expect(x.jobs).toHaveLength(25);
    expect(x.complete).toBe(true);
    expect(x.jobs?.[0]).toMatchObject({ externalId: "R0", url: "https://acme.wd1.myworkdayjobs.com/Ext/job/x/Role_0", locations: [] });
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(2);
    expect(await x.describe(x.jobs![0])).toMatchObject({ description: "Do it", locations: ["Austin, TX", "Toronto, ON"] });
  });

  it("finds the job board a company's own page embeds and reads it", async () => {
    const { deps } = fakeDeps({
      "https://acme.io/careers": () => html(`<iframe src="https://job-boards.greenhouse.io/embed/job_board?for=acmeinc"></iframe>`),
      "https://boards-api.greenhouse.io/v1/boards/acmeinc/jobs": () => json({ jobs: [] }),
    });
    const x = await extractJobs(company({}), deps);
    expect(x).toMatchObject({ outcome: "ok", method: "ats_api", source: "greenhouse", token: "acmeinc", detected: { type: "greenhouse", token: "acmeinc" }, jobs: [] });
  });

  it("reads structured job data from a company page, and asks only for changes after", async () => {
    const posting = `<script type="application/ld+json">{"@type":"JobPosting","title":"Chef","jobLocation":{"address":{"addressLocality":"Boston","addressRegion":"MA"}}}</script>`;
    const { deps } = fakeDeps({
      "https://acme.io/careers": ({ headers }) => (headers["if-none-match"] === '"v1"' ? new Response(null, { status: 304 }) : html(posting, { headers: { etag: '"v1"' } })),
    });
    const first = await extractJobs(company({}), deps);
    expect(first).toMatchObject({ outcome: "ok", method: "jsonld", source: "jsonld", etag: '"v1"' });
    expect(first.jobs?.[0].title).toBe("Chef");
    const again = await extractJobs(company({ careerPageType: "jsonld", etag: '"v1"' }), deps);
    expect(again).toMatchObject({ outcome: "not_modified", jobs: null });
  });

  it("says when a page offers no way to read its jobs", async () => {
    const { deps } = fakeDeps({ "https://acme.io/careers": () => html("<h1>Join us</h1><p>Email jobs@acme.io</p>") });
    const x = await extractJobs(company({}), deps);
    expect(x.outcome).toBe("unsupported");
    expect(x.error).toMatch(/No job list/);
  });

  it("reports a feed that isn't in the usual shape, and passes on fetch failures", async () => {
    const { deps } = fakeDeps({
      "https://api.lever.co/v0/postings/acme?mode=json": () => json({ ok: false }),
      "https://boards-api.greenhouse.io/v1/boards/gone/jobs": () => json({ error: "nope" }, { status: 404 }),
    });
    expect((await extractJobs(company({ careerPageType: "lever", atsToken: "acme" }), deps)).outcome).toBe("parse_error");
    expect((await extractJobs(company({ careerPageType: "greenhouse", atsToken: "gone" }), deps)).outcome).toBe("not_found");
  });

  it("follows robots.txt on job board hosts too", async () => {
    const { deps } = fakeDeps({ "https://api.smartrecruiters.com/robots.txt": () => new Response("User-agent: *\nDisallow: /") });
    expect((await extractJobs(company({ careerPageType: "smartrecruiters", atsToken: "acme" }), deps)).outcome).toBe("robots_disallowed");
  });
});

describe("sampling a Workday board", () => {
  const api = "https://acme.wd5.myworkdayjobs.com/wday/cxs/acme/Careers/jobs";
  const page = (offset: number) => ({
    total: 60,
    jobPostings: Array.from({ length: 20 }, (_, i) => ({ title: `Role ${offset + i}`, externalPath: `/job/Austin-TX/Role_${offset + i}`, locationsText: "Austin, TX" })),
  });
  const board = company({ careerPageUrl: "https://acme.wd5.myworkdayjobs.com/Careers", careerPageType: "workday", atsToken: "acme.wd5/Careers" });

  it("reads only the first page when finding companies, and every page when checking one", async () => {
    const { deps, calls } = fakeDeps({ [api]: (req) => json(page(JSON.parse(req.body ?? "{}").offset ?? 0)) });
    const sample = await extractJobs(board, deps, { sample: true });
    expect(sample.jobs).toHaveLength(20);
    expect(calls.filter((c) => c.url === api)).toHaveLength(1);
    const full = await extractJobs(board, deps);
    expect(full.jobs).toHaveLength(60);
    expect(calls.filter((c) => c.url === api)).toHaveLength(4);
  });
});
