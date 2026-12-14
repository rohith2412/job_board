import { describe, expect, it } from "vitest";
import { domainMatchesName, guessDomains, nameSpecificEnough, pageNamesCompany, readIdentity, rootDomain } from "../identity";

describe("reading a company's website and logo from its job board", () => {
  it("takes Ashby's listed website and square logo", () => {
    const html = `<script>window.__appData = {"organization":{"name":"Abridge","publicWebsite":"https://www.abridge.com/","theme":{"logoWordmarkImageUrl":"https://app.ashbyhq.com/api/images/org-theme-wordmark/a.png","logoSquareImageUrl":"https://app.ashbyhq.com/api/images/org-theme-logo/b.png"}}}</script>`;
    expect(readIdentity("ashby", html, "https://jobs.ashbyhq.com/abridge", "Abridge")).toEqual({
      domain: "abridge.com",
      logo: "https://app.ashbyhq.com/api/images/org-theme-logo/b.png",
    });
  });

  it("uses the company's site when a Greenhouse board forwards there", () => {
    const html = `<img src="https://abacusinsights.com/assets/logo-abacus.svg" alt="Abacus Insights">`;
    expect(readIdentity("greenhouse", html, "https://careers.abacusinsights.com/open-roles", "Abacus Insights").domain).toBe("abacusinsights.com");
  });

  it("ignores a forward to a shared hiring site", () => {
    expect(readIdentity("greenhouse", "", "https://afs.site.com/careers", "Accenture").domain).toBe("");
  });

  it("takes the logo and the company's own link from a Greenhouse-hosted board", () => {
    const html = `
      <img src="https://recruiting.cdn.greenhouse.io/job_board_renderer/banners/1/original/Header.jpg" alt="Banner" class="banner"/>
      <a href="https://www.purestorage.com/company/careers/opportunities.html">Careers</a>
      <img src="https://recruiting.cdn.greenhouse.io/external_greenhouse_job_boards/logos/000/000/180/original/Pure.png?1771855316" alt="Logo" class=""/>
      <a href="https://www.greenhouse.com">Powered by Greenhouse</a>`;
    expect(readIdentity("greenhouse", html, "https://job-boards.greenhouse.io/purestorage", "Pure Storage")).toEqual({
      domain: "purestorage.com",
      logo: "https://recruiting.cdn.greenhouse.io/external_greenhouse_job_boards/logos/000/000/180/original/Pure.png?1771855316",
    });
  });

  it("takes Lever's header logo", () => {
    const html = `<a href="https://jobs.lever.co/achievers" class="main-header-logo"><img alt="Achievers logo" src="https://lever-client-logos.s3.us-west-2.amazonaws.com/98dc.png"></a>`;
    expect(readIdentity("lever", html, "https://jobs.lever.co/achievers", "Achievers")).toEqual({
      domain: "",
      logo: "https://lever-client-logos.s3.us-west-2.amazonaws.com/98dc.png",
    });
  });

  it("never takes another company's or a shared site as the company's own", () => {
    const html = `<a href="https://www.linkedin.com/company/acme">LinkedIn</a><a href="https://www.eeoc.gov/poster">EEO</a><a href="https://www.zebra.com">Partner</a>`;
    expect(readIdentity("greenhouse", html, "https://job-boards.greenhouse.io/acme", "Acme Robotics")).toEqual({ domain: "", logo: "" });
  });

  it("takes Workable's account website and logo", () => {
    const json = JSON.stringify({ name: "AMAX", logo: "https://workablehr.s3.amazonaws.com/uploads/account/logo/603369/logo", url: "https://www.amax.com/" });
    expect(readIdentity("workable", json, "https://apply.workable.com/api/v1/accounts/amax-1", "AMAX")).toEqual({
      domain: "amax.com",
      logo: "https://workablehr.s3.amazonaws.com/uploads/account/logo/603369/logo",
    });
    expect(readIdentity("workable", "Not Found", "https://apply.workable.com/api/v1/accounts/x", "X")).toEqual({ domain: "", logo: "" });
  });

  it("guesses addresses from the name, with and without words like AI or Inc", () => {
    expect(guessDomains("Kira Learning")).toEqual(["kiralearning.com", "kiralearning.ai", "kiralearning.io", "kiralearning.co"]);
    expect(guessDomains("Weekday AI")).toEqual(["weekdayai.com", "weekdayai.ai", "weekdayai.io", "weekdayai.co", "weekday.com", "weekday.ai", "weekday.io", "weekday.co"]);
  });

  it("doesn't guess for short one-word names that many companies share", () => {
    expect(nameSpecificEnough("Apex")).toBe(false);
    expect(nameSpecificEnough("NiCE")).toBe(false);
    expect(nameSpecificEnough("Scout AI")).toBe(false);
    expect(nameSpecificEnough("Amplify")).toBe(true);
    expect(nameSpecificEnough("Kira Learning")).toBe(true);
    expect(nameSpecificEnough("GoFundMe")).toBe(true);
  });

  it("keeps a guessed site only when its title names the company and it isn't parked", () => {
    expect(pageNamesCompany("<title>Kira Learning | AI-powered CS education</title>", "Kira Learning")).toBe(true);
    expect(pageNamesCompany('<meta property="og:site_name" content="Weekday">', "Weekday AI")).toBe(true);
    expect(pageNamesCompany("<title>kiralearning.com is for sale</title>", "Kira Learning")).toBe(false);
    expect(pageNamesCompany("<title>Welcome to nginx</title>", "Kira Learning")).toBe(false);
  });

  it("finds the registrable domain and matches it to the name", () => {
    expect(rootDomain("careers.acme.com")).toBe("acme.com");
    expect(rootDomain("www.jobs.acme.co.uk")).toBe("acme.co.uk");
    expect(domainMatchesName("lucidmotors.com", "Lucid Motors")).toBe(true);
    expect(domainMatchesName("weekday.works", "Weekday AI")).toBe(true);
    expect(domainMatchesName("basepowercompany.com", "Base Power")).toBe(true);
    expect(domainMatchesName("zebra.com", "Acme Robotics")).toBe(false);
  });
});
