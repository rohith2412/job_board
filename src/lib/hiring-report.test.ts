import { describe, expect, it } from "vitest";
import { buildReport, payOf } from "./hiring-report";

describe("payOf", () => {
  it.each([
    ["$22.50 – $30.25 per hour", { value: 26.375, unit: "hour" }],
    ["$45/hr", { value: 45, unit: "hour" }],
    ["$120,000 - $150,000", { value: 135_000, unit: "year" }],
    ["$120K–$150K per year", { value: 135_000, unit: "year" }],
    ["CA$80,000", { value: 80_000, unit: "year" }],
  ])("%s", (text, pay) => expect(payOf(text)).toEqual(pay));

  it("ignores monthly, missing and implausible pay", () => {
    for (const text of ["$8,000 per month", "", "Competitive", "$3/hour", "$5,000,000"]) expect(payOf(text)).toBeNull();
  });
});

describe("buildReport", () => {
  const now = new Date("2026-12-18T12:00:00Z");
  const job = (title: string, company: string, location: string, salary = "") => ({ title, company, location, salary });
  const interns = Array.from({ length: 6 }, (_, i) => job("Software Engineer Intern", i < 4 ? "Acme" : "Beta", "San Francisco, California", `$${40 + i}/hr`));
  const counts = { companies: 3, newThisWeek: 8, withPay: 6, byLevel: { Internship: 6, "Entry level": 1, "Mid level": 0, Senior: 1, "Manager & above": 1 } };
  const locations = [{ label: "San Francisco, California", jobs: 6 }, { label: "Toronto, ON", jobs: 1 }, { label: "Remote - US", jobs: 1 }, { label: "New York City", jobs: 1 }];
  const r = buildReport({ ...counts, locations }, [...interns, job("New Grad Software Engineer", "Acme", "Toronto, ON")], now);

  it("counts roles, companies, levels and the week's new ones", () => {
    expect(r).toMatchObject({ openRoles: 9, companies: 3, newThisWeek: 8, withPay: 6, remote: 1 });
    expect(r.byLevel).toEqual({ Internship: 6, "Entry level": 1, "Mid level": 0, Senior: 1, "Manager & above": 1 });
    expect(r.byCountry).toEqual({ us: 8, canada: 1 });
  });

  it("ranks companies and cities, joining state names and codes", () => {
    expect(r.internCompanies).toEqual([{ name: "Acme", count: 4 }, { name: "Beta", count: 2 }]);
    expect(r.entryCompanies).toEqual([{ name: "Acme", count: 1 }]);
    expect(r.allCities.map((c) => c.name)).toEqual(["San Francisco, CA", "New York, NY", "Toronto, ON"]);
  });

  it("gives intern pay only with enough listings", () => {
    expect(r.internPay.usd).toMatchObject({ median: 42, count: 6 });
    expect(r.entryPay.usd).toBeNull();
  });
});
