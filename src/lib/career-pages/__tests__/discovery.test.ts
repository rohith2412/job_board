import { describe, expect, it } from "vitest";
import { boardUrl } from "../detect";
import { boardsFromLinks } from "../discovery";
import { spacingFor } from "../fetcher";

describe("boardsFromLinks", () => {
  it("finds readable job boards, names them, and counts US/Canada listings", () => {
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
    expect(by["ashby:hinge-health"]).toMatchObject({ name: "Hinge Health", regionHits: 2 });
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
    expect(spacingFor("boards-api.greenhouse.io")).toEqual({ key: "boards-api.greenhouse.io", minIntervalMs: 0 });
  });
});
