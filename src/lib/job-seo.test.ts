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
    ["New York", { locality: "New York", region: "NY", country: "US" }],
    ["Albuquerque, New Mexico", { locality: "Albuquerque", region: "New Mexico", country: "US" }],
    ["Paris, TX", { locality: "Paris", region: "TX", country: "US" }],
    ["London, Ontario, Canada", { locality: "London", region: "Ontario", country: "CA" }],
    ["Toronto, CA", { locality: "Toronto", region: "ON", country: "CA" }],
    ["Hybrid - Denver", { locality: "Denver", region: "CO", country: "US" }],
    ["San Francisco Hub", { locality: "San Francisco", region: "CA", country: "US" }],
    ["WA - Seattle", { locality: "Seattle", region: "WA", country: "US" }],
    ["California, Santa Clara", { locality: "Santa Clara", region: "California", country: "US" }],
    ["319 N Bernardo Ave, Mountain View, CA 94043", { locality: "Mountain View", region: "CA", country: "US" }],
    ["Cambridge, MA USA", { locality: "Cambridge", region: "MA", country: "US" }],
    ["Dallas, TX - Headquarters", { locality: "Dallas", region: "TX", country: "US" }],
    ["Washington, District of Columbia", { locality: "Washington", region: "District of Columbia", country: "US" }],
    ["Wilmington, DE", { locality: "Wilmington", region: "DE", country: "US" }],
    ["Olathe KS", { locality: "Olathe", region: "KS", country: "US" }],
    ["California, United States", { locality: "", region: "California", country: "US" }],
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

  it.each(["London", "London, United Kingdom", "Brazil - Rio de Janeiro", "Perth, WA, Australia", "San Jose, Costa Rica", "São Paulo", "Antwerp", "Remote - UK", "Berlin, DE", "IN - Jaipur"])("claims no US or Canadian place for %s", (raw) => {
    const p = parseJobLocation(raw);
    expect([p.places, p.countries, p.remoteCountries.filter((c) => c === "US" || c === "CA")]).toEqual([[], [], []]);
  });

  it.each([
    ["London, United Kingdom", [{ locality: "London", country: "GB" }], []],
    ["Brazil - Rio de Janeiro", [{ locality: "Rio de Janeiro", country: "BR" }], []],
    ["São Paulo", [{ locality: "São Paulo", country: "BR" }], []],
    ["Berlin, DE", [{ locality: "Berlin", country: "DE" }], []],
    ["IN - Jaipur", [{ locality: "Jaipur", country: "IN" }], []],
    ["Remote - UK", [{ locality: "", country: "GB" }], ["GB"]],
    ["Bengaluru, Karnataka", [{ locality: "Bengaluru", country: "IN" }], []],
    ["Mexico City, Mexico", [{ locality: "Mexico City", country: "MX" }], []],
    ["Toronto, ON or London, UK", [{ locality: "London", country: "GB" }], []],
  ])("places %s abroad", (raw, abroad, remote) => {
    const p = parseJobLocation(raw);
    expect([p.abroad, p.remoteCountries]).toEqual([abroad, remote]);
  });

  it.each(["London, ON", "Paris, TX", "Dublin, CA", "Remote", "Panama City, FL", "New Mexico"])("places nothing abroad for %s", (raw) => {
    expect(parseJobLocation(raw).abroad).toEqual([]);
  });

  it("never takes a Canadian city for a US one", () => {
    for (const city of ["Edmonton", "Burnaby, BC", "Waterloo / Ontario", "Toronto, CAN"]) {
      const p = parseJobLocation(city);
      expect(new Set([...p.places.map((x) => x.country), ...p.countries])).toEqual(new Set(["CA"]));
    }
  });

  it("keeps several places", () => {
    expect(parseJobLocation("Toronto, ON or Vancouver, BC (Hybrid)").places.map((p) => p.region)).toEqual(["ON", "BC"]);
  });

  it("shows a country-only job by its country", () => {
    expect(shortLocation("United States")).toBe("United States");
    expect(shortLocation("Remote - US")).toBe("Remote (US)");
  });
});
