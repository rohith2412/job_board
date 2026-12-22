import { describe, expect, it } from "vitest";
import { boardUrl } from "../detect";
import { boardsFromLinks, linksFromDirectory, linksFromMarkdown } from "../discovery";
import { spacingFor } from "../fetcher";

describe("boardsFromLinks", () => {
  it("finds readable job boards, names them, and counts their listings", () => {
    const boards = boardsFromLinks(
      [
        { url: "https://jobs.ashbyhq.com/hinge-health/079f/application?embed=true", company: "Hinge Health", locations: ["Montreal, QC, Canada"] },
        { url: "https://jobs.ashbyhq.com/Hinge-Health/123", company: "Hinge Health Inc", locations: ["London, UK"] },
        { url: "https://jobs.ashbyhq.com/hinge-health/456", company: "Hinge Health", locations: ["Remote"] },
        { url: "https://boards.greenhouse.io/embed/job_app?for=acme&token=1", company: "Acme", locations: ["Austin, TX"] },
        { url: "https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/X", company: "NVIDIA", locations: ["Santa Clara, CA"] },
        { url: "https://hdhe.fa.em3.oraclecloud.com/hcmUI/job/400057631", company: "Sainsbury's", locations: ["Belfast, UK"] },
        { url: "https://jobs.jobvite.com/acme/job/1", company: "Jobvite Co", locations: ["Austin, TX"] },
        { url: "", company: "Nothing" },
      ],
      "test"
    );
    const by = Object.fromEntries(boards.map((b) => [b.key, b]));
    expect(by["ashby:hinge-health"]).toMatchObject({ name: "Hinge Health", regionHits: 3 });
    expect(by["workday:nvidia.wd5/nvidiaexternalcareersite"]).toMatchObject({ token: "nvidia.wd5/NVIDIAExternalCareerSite", regionHits: 1 });
    // Oracle and Jobvite boards have no feed we read; Greenhouse's embed path isn't a company.
    expect(Object.keys(by).sort()).toEqual(["ashby:hinge-health", "greenhouse:acme", "workday:nvidia.wd5/nvidiaexternalcareersite"]);
  });

  it("builds a board's address back from its id", () => {
    expect(boardUrl("greenhouse", "acme")).toBe("https://boards.greenhouse.io/acme");
    expect(boardUrl("workday", "nvidia.wd5/NVIDIAExternalCareerSite")).toBe("https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite");
    expect(boardUrl("jobvite", "acme")).toBeNull();
  });

  it("spaces every company's Workday board as one site", () => {
    expect(spacingFor("nvidia.wd5.myworkdayjobs.com")).toEqual({ key: "myworkdayjobs.com", minIntervalMs: 2000 });
    expect(spacingFor("apply.workable.com")).toEqual({ key: "apply.workable.com", minIntervalMs: 3000 });
    expect(spacingFor("boards-api.greenhouse.io")).toEqual({ key: "boards-api.greenhouse.io", minIntervalMs: 0 });
  });
});

describe("reading lists of jobs and boards", () => {
  it("reads a README's table rows, carrying the company down to its ↳ rows", () => {
    const md = [
      "| Company | Role | Location | Application | Date Posted |",
      "| ------- | ---- | -------- | ----------- | ----------- |",
      "| **[Mirego](https://mirego.com)** | Dev Intern | Montreal, QC | [![Apply](https://img.shields.io/badge/-Apply-blue)](https://jobs.lever.co/mirego/a23b/) | Dec 18 |",
      "| ↳ | QA Intern | Quebec City, QC | [Apply](https://jobs.lever.co/mirego/c45d) | Dec 18 |",
      "| <a href=\"https://braze.com\"><strong>Braze ✓</strong></a> | Intern | NYC | <a href=\"https://boards.greenhouse.io/braze/jobs/1\">Apply</a> | Dec 1 |",
      "Not a table line https://jobs.lever.co/nobody/1",
    ].join("\n");
    const links = linksFromMarkdown(md);
    expect(links.filter((l) => l.url.includes("lever")).map((l) => l.company)).toEqual(["Mirego", "Mirego"]);
    expect(links.find((l) => l.url.includes("greenhouse"))?.company).toBe("Braze");
    expect(links.some((l) => /shields\.io|nobody/.test(l.url))).toBe(false);
    expect(boardsFromLinks(links, "md").find((b) => b.type === "lever")).toMatchObject({ key: "lever:mirego", name: "Mirego", regionHits: 2 });
  });

  it("reads the board directory into one board a row", () => {
    const csv = 'ats_vendor,company_name,board_slug,last_crawled\nashby,"Acme, Inc",acme,2026-07-12\ngreenhouse,Monzo,monzo,2026-07-20\nlever,Wise,wise,2026-07-21\nworkday,Big,big,2026-07-21\n';
    expect(boardsFromLinks(linksFromDirectory(csv), "dir").map((b) => `${b.key}=${b.name}`)).toEqual(["ashby:acme=Acme, Inc", "greenhouse:monzo=Monzo", "lever:wise=Wise"]);
    expect(() => linksFromDirectory("a,b\n1,2\n")).toThrow();
  });
});

describe("company career sites", () => {
  it("finds a company's own career site from a link to one of its job pages, but not shared platforms or job sites", () => {
    const boards = boardsFromLinks(
      [
        { url: "https://jobs.l3harris.com/job/Bristol-Senior-FPGA-Engineer-PA-19007/1439974200/", company: "L3Harris Technologies" },
        { url: "https://jobs.l3harris.com/job/Melbourne-Engineer-FL/1439974201/", company: "L3Harris" },
        { url: "https://ats.rippling.com/acme/jobs/7f3a2b10-1111", company: "Acme" },
        { url: "https://ats.rippling.com/beta/jobs/7f3a2b10-2222", company: "Beta" },
        { url: "https://ats.rippling.com/gamma/jobs/7f3a2b10-3333", company: "Gamma" },
        { url: "https://www.linkedin.com/jobs/view/1234567", company: "Someone" },
        { url: "https://acme.wd5.myworkdayjobs.com/en-US/External/job/X_123456", company: "Acme" },
        { url: "https://acme.com/about", company: "Acme" },
      ],
      "links"
    );
    expect(boards.filter((b) => b.type === "sitemap").map((b) => `${b.token}=${b.name}`)).toEqual(["jobs.l3harris.com=L3Harris Technologies"]);
  });
});
