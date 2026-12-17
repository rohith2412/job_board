import { describe, expect, it } from "vitest";
import { companySeo, shortLocation } from "./job-seo";
import { parseJobLocation } from "./job-location";

const job = (title: string, location = "Austin, TX", experienceType = "Full-time") => ({ title, company: "Acme", location, experienceType });

describe("companySeo", () => {
  it("calls a company with only regular roles 'Careers', never new grad", () => {
    const { title, description } = companySeo("Quora", [job("Senior Machine Learning Engineer"), job("Senior Software Engineer")]);
    expect(title).toBe("Quora Careers: 2 Open Jobs");
    expect(description).not.toMatch(/new grad|students/i);
  });

  it("counts internships beside other jobs", () => {
    const { title } = companySeo("SambaNova", [job("ML Engineer Intern", "Austin, TX", "Internship"), job("AI Engineer"), job("Cloud Engineer")]);
    expect(title).toBe("SambaNova Careers: 2 Jobs & 1 Internship Open");
  });

  it("leads with internships when that is all there is", () => {
    const { title, description } = companySeo("Analog Devices", [job("Embedded Software Engineer Intern", "Toronto, ON", "Internship")]);
    expect(title).toBe("Analog Devices Internships 2027: 1 Open Role");
    expect(description).toMatch(/for students and new grads in Toronto, ON/);
  });
});

describe("parseJobLocation for Google's job listings", () => {
  it.each([
    ["San Francisco", { locality: "San Francisco", region: "CA", country: "US" }],
    ["San Francisco Office", { locality: "San Francisco", region: "CA", country: "US" }],
    ["New York City", { locality: "New York", region: "NY", country: "US" }],
    ["Toronto", { locality: "Toronto", region: "ON", country: "CA" }],
    ["Canada - Toronto", { locality: "Toronto", region: "ON", country: "CA" }],
    ["Boston - Massachusetts", { locality: "Boston", region: "Massachusetts", country: "US" }],
    ["Washington D.C.", { locality: "Washington", region: "DC", country: "US" }],
    ["Austin, TX", { locality: "Austin", region: "TX", country: "US" }],
    ["San Diego, CA - Remote", { locality: "San Diego", region: "CA", country: "US" }],
    ["California", { locality: "", region: "California", country: "US" }],
    ["Ontario", { locality: "", region: "Ontario", country: "CA" }],
  ])("%s", (raw, place) => {
    expect(parseJobLocation(raw).places).toEqual([place]);
  });

  it.each([
    ["United States", [], ["US"], false],
    ["Canada", [], ["CA"], false],
    ["Remote - US", [], ["US"], true],
    ["Remote, Canada", [], ["CA"], true],
    ["US Remote", [], ["US"], true],
  ])("%s names only a country", (raw, places, countries, remote) => {
    const p = parseJobLocation(raw);
    expect(p.places).toEqual(places);
    expect(p.countries).toEqual(countries);
    expect(p.remote).toBe(remote);
    if (remote) expect(p.remoteCountries).toEqual(countries);
  });

  it("keeps several places", () => {
    expect(parseJobLocation("Toronto, ON or Vancouver, BC (Hybrid)").places.map((p) => p.region)).toEqual(["ON", "BC"]);
  });

  it("shows a country-only job by its country", () => {
    expect(shortLocation("United States")).toBe("United States");
    expect(shortLocation("Remote - US")).toBe("Remote (US)");
  });
});
