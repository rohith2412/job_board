import { describe, expect, it } from "vitest";
import type { Inbox, InboxJob } from "@/lib/hiring-inboxes";
import { NO_FILTERS, choiceLine, inboxOptions, inboxPreview, inboxQuery, inboxRows, inboxShapes, parseInboxFilters } from "@/lib/inbox-filters";
import { fieldOf, isInternship } from "@/lib/job-fields";

const job = (title: string, ...countries: string[]): InboxJob => ({ slug: title, title, field: fieldOf(title), countries, intern: isInternship(title) });
const inbox = (company: string, industry: string, ...jobs: InboxJob[]): Inbox => ({ email: `jobs@${company}.com`, kind: "hiring", company, logo: "", industry, jobs });
const ALL = [
  inbox("a", "Health", job("Registered Nurse", "Canada"), job("Software Engineer Intern", "United States")),
  inbox("b", "Software", job("Software Engineer", "Canada"), job("Software Engineer", "Germany")),
  inbox("c", "Software"),
];

describe("kind of job from a title", () => {
  it.each([
    ["Home Care Nurse (RN)", "healthcare"],
    ["Medizinische Fachangestellte", "healthcare"],
    ["Full Time Virtual Teacher, Biology", "education"],
    ["Senior Product Manager - AI-First", "product-projects"],
    ["Machine Learning Engineer", "data-ai"],
    ["Full Stack Developer", "software-it"],
    ["Graduate ASIC Physical Design Engineer", "engineering"],
    ["Steuerfachangestellter", "finance"],
    ["Truck Driver", "trades"],
    ["General Application", ""],
  ])("%s", (title, field) => expect(fieldOf(title)).toBe(field));
  it("knows internships", () => {
    expect(isInternship("Werkstudent Marketing")).toBe(true);
    expect(isInternship("Internal Auditor")).toBe(false);
  });
});

describe("hiring email filters", () => {
  it("asks only when nothing was ever chosen", () => {
    expect(parseInboxFilters({})).toBeNull();
    expect(parseInboxFilters({ utm_source: "x" })).toBeNull();
    expect(parseInboxFilters({ field: "nonsense" })).toBeNull();
    expect(parseInboxFilters(Object.fromEntries(new URLSearchParams(inboxQuery(NO_FILTERS))))).toEqual(NO_FILTERS);
  });
  it("keeps the choices through the address", () => {
    const f = { field: "software-it", country: "United States", intern: true, industry: "Food & drink" };
    expect(parseInboxFilters(Object.fromEntries(new URLSearchParams(inboxQuery(f))))).toEqual(f);
  });
  it("needs one job to be all of what was chosen", () => {
    // "a" has a software job and a job in Canada, but not a software job in Canada.
    const rows = inboxRows(ALL, { ...NO_FILTERS, field: "software-it", country: "Canada" });
    expect(rows.map((r) => [r.company, r.open])).toEqual([["b", 1]]);
  });
  it("shows companies with nothing open only when no kind of job is asked for", () => {
    expect(inboxRows(ALL, NO_FILTERS)).toHaveLength(3);
    expect(inboxRows(ALL, { ...NO_FILTERS, intern: true }).map((r) => r.company)).toEqual(["a"]);
  });
  it("counts each menu under the other choices, and keeps the one chosen", () => {
    const o = inboxOptions(ALL, { ...NO_FILTERS, field: "healthcare", country: "Germany" });
    expect(o.countries).toEqual([{ value: "Canada", name: "Canada", count: 1 }, { value: "Germany", name: "Germany", count: 0 }]);
    expect(o.fields).toEqual([{ value: "software-it", name: "Software and IT", count: 1 }, { value: "healthcare", name: "Healthcare", count: 0 }]);
  });
  it("sends the first questions no addresses", () => {
    expect(JSON.stringify(inboxShapes(ALL))).not.toContain("@");
  });
});

describe("the paywall", () => {
  it("counts what fits, and has no address or company name in it", () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ ...inbox(`acme${i}`, "Health", job("Registered Nurse", i % 3 ? "Canada" : "Germany")), logo: `https://logos.example/${i}.png` }));
    const p = inboxPreview(many, { ...NO_FILTERS, country: "Germany" });
    expect(p.fits).toBe(20);
    expect(p.logos).toHaveLength(12);
    expect(JSON.stringify(p)).not.toMatch(/@|acme/);
  });
  it("says what they chose in a plain sentence", () => {
    const say = (f: Partial<typeof NO_FILTERS>, n = 44) => choiceLine({ ...NO_FILTERS, ...f }, n);
    expect(say({ field: "software-it", country: "United States" })).toBe("Get 44 emails for software and IT jobs in the United States.");
    expect(say({ field: "hr", intern: true, country: "Canada" }, 1)).toBe("Get 1 email for HR and recruiting internships in Canada.");
    expect(say({ country: "Germany" })).toBe("Get 44 emails for jobs in Germany.");
    expect(say({ industry: "Education" })).toBe("Get 44 emails for jobs at Education companies.");
    expect([say({}), say({ country: "Japan" }, 0)]).toEqual(["", ""]);
  });
});
