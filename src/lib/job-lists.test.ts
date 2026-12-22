import { describe, expect, it } from "vitest";
import { placesCondition, buildPlaces, findPlace, LIST_ROLES, listIntro, listsFor, payRange, placeName, rolesOf } from "./job-lists";

const row = (label: string, jobs = 1, newest = "2026-12-01") => ({ label, jobs, newest });
const roles = (title: string, type = "Full-time") => rolesOf(title, type).map((r) => r.slug);

describe("buildPlaces", () => {
  const places = buildPlaces([
    row("Austin, TX", 10), row("Austin, Texas, United States", 5, "2026-12-19"), row("New York", 8), row("New York City, NY", 2), row("Buffalo, NY", 3),
    row("Arlington, VA", 6), row("Arlington, TX", 2), row("Toronto, ON", 4), row("Montréal, Quebec", 1), row("Montreal, QC", 2), row("London", 9),
    row("Washington, DC", 3), row("Seattle, WA", 2), row("Remote - US", 7), row("Austin, TX; Seattle, WA", 1), row("319 N Bernardo Ave, Mountain View, CA 94043", 1),
  ]);
  const at = (slug: string) => findPlace(places, slug);

  it("joins one city's spellings and counts each job once", () => {
    expect(at("austin")).toMatchObject({ name: "Austin, TX", kind: "city", jobs: 16, newest: "2026-12-19" });
    expect(at("new-york")).toMatchObject({ name: "New York, NY", jobs: 10 });
    expect(at("montreal")).toMatchObject({ jobs: 3 });
    expect(at("texas")).toMatchObject({ kind: "region", jobs: 18 });
  });

  it("names a place the way the location filter does", () => {
    expect(placeName(at("united-states")!)).toEqual(["United States"]);
    expect(placeName(at("austin")!)).toEqual(["Austin, TX"]);
    expect(placeName(at("new-york-state")!)).toEqual(["New York State", "NY"]);
    expect(placeName(buildPlaces([row("Atlanta, Georgia")]).find((p) => p.kind === "region")!)).toEqual(["Georgia, US", "GA"]);
  });

  it("gives every place one address", () => {
    expect(new Set(places.map((p) => p.slug)).size).toBe(places.length);
    expect(at("arlington")!.slug).toBe("arlington-va");
    expect(at("arlington-tx")!.name).toBe("Arlington, TX");
    expect(at("austin")!.slug).toBe("austin-tx");
    expect(at("new-york")!.slug).toBe("new-york-ny");
    expect(at("new-york-state")).toMatchObject({ kind: "region", jobs: 13 });
    expect(at("washington")!.slug).toBe("washington-dc");
    expect(at("washington-state")).toMatchObject({ jobs: 3 });
    expect(at("mountain-view-ca")).toMatchObject({ jobs: 1 });
  });

  it("knows the countries, in the US, Canada and everywhere else", () => {
    expect(at("canada")!.jobs).toBe(7);
    expect(at("united-states")!.labels).toContain("Remote - US");
    expect(at("united-kingdom")).toMatchObject({ name: "the United Kingdom", kind: "country", country: "GB", jobs: 9 });
    expect(at("london")).toMatchObject({ slug: "london-united-kingdom", name: "London, United Kingdom", kind: "city", jobs: 9 });
    expect(at("united-states")!.labels).not.toContain("London");
  });
});

describe("listsFor", () => {
  const hrefs = (location: string, title = "Data Engineer") => listsFor(title, "Full-time", location).map((l) => l.href.replace("/jobs/", ""));
  it("links a job to the lists it is in, at the addresses those lists have", () => {
    expect(hrefs("Austin, Texas, United States")).toEqual(["roles/data-engineer", "in/austin-tx", "in/texas"]);
    expect(hrefs("Haskell, TX")).toEqual(["roles/data-engineer", "in/texas"]);
    expect(hrefs("Washington, DC")).toEqual(["roles/data-engineer", "in/washington-dc"]);
    expect(hrefs("New York (Hybrid)", "Barista")).toEqual(["in/new-york-ny", "in/new-york-state"]);
    expect(hrefs("Canada - Remote")).toEqual(["roles/data-engineer", "in/canada", "remote"]);
    expect(hrefs("London, UK")).toEqual(["roles/data-engineer"]);
  });
});

describe("rolesOf", () => {
  it("files a job under its roles", () => {
    expect(roles("Senior Full Stack Software Engineer")).toEqual(["software-engineer", "full-stack-engineer"]);
    expect(roles("Enterprise Account Executive")).toEqual(["account-executive", "sales"]);
    expect(roles("Senior Accountant")).toEqual(["accountant"]);
    expect(roles("Barista")).toEqual([]);
  });

  it("keeps internships apart", () => {
    expect(roles("Software Engineer Intern")).toEqual(["software-engineering-internships"]);
    expect(roles("Marketing, Summer 2027", "Internship")).toEqual(["business-internships"]);
    expect(roles("Internal Tools Software Engineer")).toEqual(["software-engineer"]);
  });

  it("has one address per role", () => {
    expect(new Set(LIST_ROLES.map((r) => r.slug)).size).toBe(LIST_ROLES.length);
  });
});

describe("what a list says about its jobs", () => {
  const facts = { companies: [{ name: "Stripe", jobs: 9 }, { name: "Ramp", jobs: 5 }, { name: "Xero", jobs: 2 }], companyCount: 40, pay: null, remote: 12, newWeek: 1 };

  it("says only what is true", () => {
    expect(listIntro("data engineer jobs", 100, facts)).toBe("100 open data engineer jobs from 40 companies, with the most at Stripe, Ramp and Xero. 12 can be done remotely. 1 was posted in the last 7 days.");
    expect(listIntro("jobs", 2, { ...facts, companyCount: 1, remote: 2, newWeek: 0 })).toBe("2 open jobs from one company.");
  });

  it("gives a pay range only with enough salaries, in one currency", () => {
    const usd = Array.from({ length: 9 }, (_, i) => `$${100 + i * 10}K`);
    expect(payRange(usd, "USD")).toEqual({ low: 120_000, high: 160_000, currency: "USD" });
    expect(payRange(usd.slice(0, 5), "USD")).toBeNull();
    expect(payRange([...usd, "$40 per hour", "CA$90K"], "USD")).toEqual(payRange(usd, "USD"));
    expect(payRange(usd, "CAD")).toBeNull();
  });
});

describe("placesCondition", () => {
  const states = ["Austin, TX", "Austin, Texas", "Reno, NV (Hybrid)", "Remote - US", "New York, NY"];
  const us = [...Array.from({ length: 700 }, (_, i) => `${states[i % 5]} ${i}`), "Hybrid - Denver", "Chicago"];
  const abroad = [...Array.from({ length: 400 }, (_, i) => `Berlin ${i}, Germany`), "Toronto, CA", "Tbilisi, Georgia"];
  const all = [...us, ...abroad];
  // What the database does with the three kinds of condition.
  type Condition = { $or?: Condition[]; location?: { $in?: string[]; $nin?: string[]; $regex?: string } };
  const matches = (c: Condition, label: string): boolean => {
    if (c.$or) return c.$or.some((x) => matches(x, label));
    const l = c.location ?? {};
    return (!l.$in || l.$in.includes(label)) && (!l.$nin || !l.$nin.includes(label)) && (!l.$regex || new RegExp(l.$regex).test(label));
  };

  it("names a few places one by one", () => {
    expect(placesCondition(["Austin, TX"], all)).toEqual({ location: { $in: ["Austin, TX"] } });
    expect(placesCondition([], all)).toEqual({ location: { $in: [] } });
  });

  it("says the US as a pattern and its exceptions, for exactly the same labels", () => {
    const c = placesCondition(us, all);
    expect(all.filter((l) => matches(c, l))).toEqual(us);
    expect(JSON.stringify(c).length).toBeLessThan(2_000);
  });

  it("finds the same labels when the pattern is no help", () => {
    const many = Array.from({ length: 900 }, (_, i) => `Pune ${i}, India`);
    for (const rest of [abroad, [...abroad, ...us]]) expect([...many, ...rest].filter((l) => matches(placesCondition(many, [...many, ...rest]), l))).toEqual(many);
  });
});
