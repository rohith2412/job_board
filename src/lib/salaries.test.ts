import { describe, expect, it, vi } from "vitest";
import { buildPlaces, ROLE_BY_SLUG } from "./job-lists";
import { buildRoleSalaries, buildSalaries, companyPay, priced, roleQuestions, searchPay, type PaidJob } from "./salaries";
import { lockedPayJsonLd, payRank, payText, rangeText, splitPay, typedPay } from "./salary-text";

vi.mock("./data", () => ({ getLogosFor: vi.fn(), getPlaces: vi.fn() }));

const job = (over: Partial<PaidJob> = {}): PaidJob => ({ slug: "a", title: "Software Engineer", company: "Acme", location: "San Francisco, CA", salary: "$100K – $140K", ...over });
const many = (count: number, over: (i: number) => Partial<PaidJob>) => Array.from({ length: count }, (_, i) => job({ slug: `j${i}`, title: `Software Engineer ${i}`, ...over(i) }));

describe("the pay of one job", () => {
  it("is the middle of its range, in the currency of its place", () => {
    expect(priced(job())).toMatchObject({ value: 120_000, currency: "USD", level: "Mid level" });
    expect(priced(job({ location: "Toronto, ON" }))).toMatchObject({ currency: "CAD" });
    expect(priced(job({ salary: "€50K – €60K", location: "Berlin, Germany" }))).toMatchObject({ currency: "EUR" });
  });

  it("is by the hour for internships and by the year for the rest", () => {
    expect(priced(job({ title: "Software Engineer Intern", salary: "$40 – $50 per hour" }))).toMatchObject({ value: 45, level: "Internship" });
    expect(priced(job({ title: "Software Engineer Intern" }))).toBeNull();
    expect(priced(job({ salary: "$40 – $50 per hour" }))).toBeNull();
  });

  it("is left out when it can't be compared", () => {
    for (const salary of ["", "Competitive", "$93,000–$988,000 per year", "MX$900K – MX$1.1M", "INR 3,000,000–INR 5,000,000 per year", "R$250K – R$300K", "₱1,608,147 – ₱2,056,978"])
      expect(priced(job({ salary, location: "Remote" })), salary).toBeNull();
    for (const salary of ["US$100K – US$140K", "CA$100K – CA$140K", "C$100K"]) expect(priced(job({ salary })), salary).not.toBeNull();
  });
});

describe("the salaries page", () => {
  it("counts a job posted in many cities once", () => {
    const s = buildSalaries([...many(5, () => ({})), ...many(5, (i) => ({ slug: `again${i}`, location: "Austin, TX" }))]);
    expect(s).toMatchObject({ jobs: 5, companies: 1 });
    expect(s.groups.USD["All levels"]?.jobs).toBe(5);
  });

  it("never mixes currencies, or internships with jobs", () => {
    const s = buildSalaries([
      ...many(6, () => ({})),
      ...many(6, () => ({ company: "Maple", location: "Toronto, ON", salary: "$80K" })),
      ...many(6, (i) => ({ title: `Software Engineer Intern ${i}`, salary: "$50/hr" })),
    ]);
    expect(s.groups.USD["All levels"]).toMatchObject({ jobs: 6, mid: 120_000 });
    expect(s.groups.CAD["All levels"]).toMatchObject({ jobs: 6, mid: 80_000 });
    expect(s.groups.USD.Internship).toMatchObject({ jobs: 6, mid: 50 });
  });

  it("shows only groups, roles and companies with enough jobs, best paid first", () => {
    const s = buildSalaries([...many(5, () => ({})), ...many(3, () => ({ company: "Rich", salary: "$300K" })), ...many(2, () => ({ company: "Tiny", salary: "$900K" }))]);
    const g = s.groups.USD["All levels"]!;
    expect(g.companies.map((c) => c.name)).toEqual(["Rich", "Acme"]);
    expect(g.roles.map((r) => r.slug)).toEqual(["software-engineer"]);
    expect(g.top[0]).toMatchObject({ company: "Tiny", min: 900_000 });
    expect(s.groups.USD.Senior).toBeUndefined();
  });

  it("writes pay short", () => {
    expect(payText(174_950, "USD", false)).toBe("$175K");
    expect(payText(1_000_000, "USD", false)).toBe("$1M");
    expect(payText(26.5, "CAD", true)).toBe("CA$26.50");
    expect(rangeText(45, 45, "GBP", true)).toBe("£45");
    expect(rangeText(100_000, 140_000, "EUR", false)).toBe("€100K – €140K");
  });
});

describe("one role's page", () => {
  const role = ROLE_BY_SLUG.get("software-engineer")!;

  it("has pay by level, and by place in the place's own currency", () => {
    const s = buildRoleSalaries(
      [
        ...many(6, () => ({ location: "Seattle, WA; Toronto, ON", salary: "US$100K" })),
        ...many(5, (i) => ({ title: `Senior Software Engineer ${i}`, salary: "$200K" })),
        ...many(9, (i) => ({ title: `Accountant ${i}` })),
      ],
      role,
    );
    const g = s.groups.USD!;
    expect(g.jobs).toBe(11);
    expect(g.levels.map((l) => [l.name, l.mid])).toEqual([["Mid level", 100_000], ["Senior", 200_000]]);
    expect(g.places.map((p) => p.name)).toEqual(expect.arrayContaining(["Seattle, WA", "San Francisco, CA"]));
    expect(g.places.map((p) => p.name).join()).not.toMatch(/Toronto|Ontario|Canada|United States/);
    expect(roleQuestions(role, s)[0].a).toContain("11 open jobs");
  });

  it("says nothing with too few jobs", () => {
    const s = buildRoleSalaries(many(4, () => ({})), role);
    expect(s.groups).toEqual({});
    expect(roleQuestions(role, s)).toEqual([]);
  });
});

describe("one company's pay", () => {
  it("needs three jobs, and shows a lone job's own range", () => {
    expect(companyPay(many(2, () => ({})))).toBeNull();
    const pay = companyPay([...many(3, () => ({})), job({ title: "Accountant", salary: "$70K – $90K" })])!;
    expect(pay).toMatchObject({ currency: "USD", jobs: 4 });
    expect(pay.roles.find((r) => r.slug === "accountant")).toMatchObject({ low: 70_000, mid: 80_000, high: 90_000, jobs: 1 });
  });

  it("can be searched for only if its page shows it", () => {
    expect(buildSalaries([...many(3, () => ({})), ...many(2, () => ({ company: "Tiny" }))]).find.companies).toEqual([{ name: "Acme", slug: "acme" }]);
  });
});

describe("checking your own pay", () => {
  it("reads what people type", () => {
    for (const t of ["120000", "$120,000", "120k", "120", "CA$120K"]) expect(typedPay(t, false), t).toBe(120_000);
    expect(typedPay("45.50", true)).toBe(45.5);
    for (const t of ["", "abc", "0", "-5", "1.2.3"]) expect(typedPay(t, false), t).toBeNull();
  });

  it("places it among the jobs", () => {
    const marks = Array.from({ length: 21 }, (_, i) => 100 + i * 10);
    expect([50, 100, 200, 205, 300, 301].map((v) => payRank(marks, v))).toEqual([0, 0, 50, 53, 100, 100]);
    expect(payRank([5, 5, 5], 5)).toBe(0);
  });
});

describe("the salary search", () => {
  const all = [
    ...many(3, (i) => ({ title: `Registered Nurse ${i}`, company: "Mercy", location: "Austin, TX", salary: "$80K" })),
    ...many(2, (i) => ({ title: `Senior Nurse ${i}`, company: "Mercy", location: "Dallas, Texas", salary: "$110K" })),
    ...many(4, (i) => ({ title: `Software Engineer ${i}`, company: "Boston Dynamics", location: "Waltham, MA", salary: "$150K" })),
    ...many(2, (i) => ({ title: `Software Engineer Intern ${i}`, company: "Acme", location: "Boston, MA", salary: "$50/hr" })),
    ...many(2, (i) => ({ title: `Airline Pilot ${i}`, company: "Jet", location: "Remote", salary: "$200K" })),
  ];
  const places = buildPlaces([...new Set(all.map((j) => j.location!))].map((label) => ({ label, jobs: 1, newest: "" })));
  const run = (q: string) => searchPay(all, q, places);

  it("finds titles, companies, places and levels, together or alone", () => {
    expect(run("nurses")).toMatchObject({ jobs: 5, place: null });
    expect(run("nurse in Austin")).toMatchObject({ jobs: 3, place: "Austin, TX" });
    expect(run("Texas nurse salary")).toMatchObject({ jobs: 5, place: "Texas" });
    expect(run("nurse tx").jobs).toBe(5);
    expect(run("texas").jobs).toBe(5);
    expect(run("senior nurse").groups.USD).toMatchObject({ jobs: 2, mid: 110_000 });
    expect(run("mercy").jobs).toBe(5);
    expect(run("remote pilot")).toMatchObject({ jobs: 2, place: "Remote" });
  });

  it("knows short forms, and doesn't find short words inside longer ones", () => {
    expect(run("swe").jobs).toBe(4);
    expect(run("rn").jobs).toBe(3);
    expect(run("ai").jobs).toBe(0);
  });

  it("takes a place's name in a company's name as the company", () => {
    expect(run("boston dynamics")).toMatchObject({ jobs: 4, place: null });
  });

  it("keeps internships apart, by the hour", () => {
    expect(run("software engineer").hourly).toBe(false);
    expect(run("software intern")).toMatchObject({ jobs: 2, hourly: true });
    expect(run("software intern").groups.USD?.mid).toBe(50);
  });

  it("finds nothing for nonsense, and never breaks on symbols", () => {
    for (const q of ["zzzz", "", "the", "(((", "c++", "a|b*"]) expect(run(q).jobs, q).toBe(0);
  });
});

describe("pay that needs signing in", () => {
  it("is found in a sentence, whole", () => {
    expect(splitPay("The middle of 501 open jobs pays $224K a year. Half of them pay CA$26.50 – CA$1.2M.")).toEqual(["The middle of 501 open jobs pays ", "$224K", " a year. Half of them pay ", "CA$26.50 – CA$1.2M", "."]);
    expect(splitPay("By the middle job: OpenAI ($366K), Acme (£45).")).toEqual(["By the middle job: OpenAI (", "$366K", "), Acme (", "£45", ")."]);
  });

  it("is named to search engines as locked", () => {
    expect(lockedPayJsonLd({ name: "Salaries", path: "/salaries" })).toMatchObject({ isAccessibleForFree: false, hasPart: { cssSelector: ".pay-locked" } });
  });
});
