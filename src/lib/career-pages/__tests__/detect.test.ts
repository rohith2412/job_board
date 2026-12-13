import { describe, expect, it } from "vitest";
import { detectFromUrl } from "../detect";

describe("detectFromUrl", () => {
  it.each([
    ["https://boards.greenhouse.io/stripe", "greenhouse", "stripe"],
    ["https://job-boards.greenhouse.io/figma/jobs/123", "greenhouse", "figma"],
    ["https://boards.greenhouse.io/embed/job_board?for=discord", "greenhouse", "discord"],
    ["https://jobs.lever.co/palantir", "lever", "palantir"],
    ["https://jobs.eu.lever.co/acme", "lever", "acme"],
    ["https://jobs.ashbyhq.com/openai", "ashby", "openai"],
    ["https://jobs.smartrecruiters.com/Visa", "smartrecruiters", "Visa"],
    ["https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite", "workday", "nvidia.wd5/NVIDIAExternalCareerSite"],
    ["https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/details/x", "workday", "nvidia.wd5/NVIDIAExternalCareerSite"],
    ["https://apply.workable.com/huggingface", "workable", "huggingface"],
    ["https://acme.workable.com", "workable", "acme"],
    ["https://acme.recruitee.com", "recruitee", "acme"],
    ["https://acme.teamtailor.com/jobs", "teamtailor", "acme"],
    ["https://acme.jobs.personio.de", "personio", "acme"],
    ["https://acme.bamboohr.com/careers", "bamboohr", "acme"],
    ["https://jobs.jobvite.com/acme", "jobvite", "acme"],
  ])("%s", (url, type, token) => {
    expect(detectFromUrl(url)).toEqual({ type, token });
  });

  it("leaves a company's own career page for the page check", () => {
    expect(detectFromUrl("https://stripe.com/jobs")).toEqual({ type: "unknown", token: "" });
    expect(detectFromUrl("https://www.workable.com/careers")).toEqual({ type: "unknown", token: "" });
  });

  it("needs a company id on the job board", () => {
    expect(detectFromUrl("https://boards.greenhouse.io")).toEqual({ type: "unknown", token: "" });
    expect(detectFromUrl("https://jobs.lever.co/")).toEqual({ type: "unknown", token: "" });
  });
});
