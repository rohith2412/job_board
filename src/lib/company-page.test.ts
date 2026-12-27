import { describe, expect, it } from "vitest";
import { companyAbout } from "./company-about";
import { companyFacts, companyQuestions, others } from "./company-facts";

describe("what a company says it does", () => {
  const line = "Wallapop is a Barcelona based scale-up driven by conscious consumption.";

  it("finds the line its posts share", () => {
    expect(companyAbout("wallapop", [`${line} 💫\n\nThe Challenge\n\nWe need an analyst.`, `About us: ${line} More.`, "Wallapop runs one odd project for a single team this year."])).toBe(line);
  });

  it("leaves out lines about the vacancy or the law", () => {
    for (const s of ["Acme is an equal opportunity employer and values every person.", "Acme is looking for a driver to join the depot in Leeds.", "Acme is committed to a workplace free of harassment for all.", "Acmeville is a town in the north of the country, near the sea."])
      expect(companyAbout("Acme", [s])).toBeNull();
  });

  it("copes with names that mean something in a pattern", () => {
    expect(companyAbout("C++ (Labs)", ["C++ (Labs) builds compilers for very small computers."])).toBe("C++ (Labs) builds compilers for very small computers.");
    expect(companyAbout("", ["x"])).toBeNull();
  });
});

describe("a company's facts", () => {
  const open = [
    { slug: "a", title: "Software Engineer", company: "Acme", location: "Austin, TX; New York, NY", salary: "$150K – $200K", experienceType: "Full-time" },
    { slug: "b", title: "Software Engineer Intern", company: "Acme", location: "Austin, TX", salary: "", experienceType: "Internship" },
    { slug: "c", title: "Account Executive", company: "Acme", location: "Remote (US)", salary: "", experienceType: "Full-time" },
  ];
  const f = companyFacts(open);

  it("counts cities one by one, most jobs first", () => {
    expect(f.where).toEqual(["Austin, TX", "New York, NY"]);
    expect(f).toMatchObject({ total: 3, remote: 1, internships: 1, country: "united-states" });
  });

  it("answers only what the jobs say", () => {
    const answers = companyQuestions("Acme", f).map((x) => x.a);
    expect(answers[0]).toBe("Yes. Acme has 3 jobs open, in Austin, TX; New York, NY.");
    expect(answers[1]).toBe("Yes. 1 of its 3 open jobs is listed as remote.");
    expect(answers[2]).toMatch(/1 internship/);
    expect(answers[3]).toBe("1 of its 3 open jobs states the pay. For example, Software Engineer: $150K – $200K.");
    const bare = companyQuestions("Acme", companyFacts([{ slug: "c", title: "Senior Manager", company: "Acme" }]));
    expect(bare[0].a).toBe("Yes. Acme has 1 job open.");
    expect(bare.some((x) => x.q.includes("pay"))).toBe(false);
  });

  it("leaves the company itself out of similar companies", () => {
    expect(others([{ name: "ACME", jobs: 9 }, { name: "Other", jobs: 2 }, { name: "株式会社", jobs: 1 }], "Acme")).toEqual([{ name: "Other", jobs: 2 }]);
  });
});
