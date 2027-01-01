import { describe, expect, it } from "vitest";
import "./match.js";

const { matchField, matchPlace, matchOption, answerFor, memoryKey, isApply } = (globalThis as unknown as {
  rebletMatch: { matchField: (f: { id?: string; name?: string; autocomplete?: string; label?: string }) => string | null; isApply: (text: string) => boolean; memoryKey: (q: string, company: string) => string | null; answerFor: (q: string, details: Record<string, unknown>) => { wants: string[]; strict?: boolean } | null; matchOption: (a: { wants: string[]; strict?: boolean; exact?: boolean }, options: string[]) => number; matchPlace: (saved: string, options: string[]) => number };
}).rebletMatch;

describe("which detail a field asks for", () => {
  it("knows Greenhouse's own fields by id, on the new and old forms", () => {
    expect(matchField({ id: "first_name", label: "First Name*" })).toBe("firstName");
    expect(matchField({ id: "candidate-location", label: "Location (City)*" })).toBe("location");
    expect(matchField({ id: "job_application_email" })).toBe("email");
  });

  it("knows the standard fields of other sites' forms", () => {
    expect(matchField({ name: "urls[LinkedIn]", label: "LinkedIn URL" })).toBe("linkedin");
    expect(matchField({ name: "name", label: "Full name✱" })).toBe("fullName");
    expect(matchField({ id: "_systemfield_name", label: "Name" })).toBe("fullName");
    expect(matchField({ name: "firstname" })).toBe("firstName");
    expect(matchField({ autocomplete: "family-name", label: "Nachname" })).toBe("lastName");
    expect(matchField({ name: "referrer_email", label: "Referrer" })).toBeNull();
  });

  it("knows a company's own questions by label", () => {
    for (const [label, key] of [
      ["LinkedIn Profile", "linkedin"], ["LinkedIn Profile URL *", "linkedin"], ["What is your LinkedIn URL?", "linkedin"], ["GitHub (optional)", "github"], ["Github or similar portfolio link (if you do not have one, enter N/A):", "github"],
      ["Website", "website"], ["Portfolio/Website", "website"], ["Full name*", "fullName"], ["Current location", "location"],
    ]) expect(matchField({ id: "question_123", label }), label).toBe(key);
  });

  it("leaves everything else to the person", () => {
    for (const label of [
      "Did you find us on LinkedIn?", "Your manager's email", "Referrer's first name", "Are you legally authorized to work in the United States?*",
      "Will you need sponsorship?", "Gender", "Are you willing to relocate to this location?", "Website password", "Company name", "",
    ]) expect(matchField({ id: "question_123", label }), label).toBeNull();
    expect(matchField({ id: "constructor" })).toBeNull();
  });
});

describe("which suggested place is theirs", () => {
  const londons = ["London, England, United Kingdom", "London, Ontario, Canada", "Londonderry, Northern Ireland, United Kingdom"];
  it("picks the one that fits", () => {
    expect(matchPlace("London, Ontario, Canada", londons)).toBe(1);
    expect(matchPlace("toronto", ["Toronto, Ontario, Canada"])).toBe(0);
  });
  it("knows short names for countries", () => {
    expect(matchPlace("Austin, Texas, USA", ["Austin, Texas, United States", "Austin, Minnesota, United States"])).toBe(0);
  });
  it("picks none when several or none fit", () => {
    expect(matchPlace("London", londons)).toBe(-1);
    expect(matchPlace("Paris, France", londons)).toBe(-1);
    expect(matchPlace("", londons)).toBe(-1);
  });
});

it("knows an Apply button from other buttons", () => {
  for (const text of ["Apply", " Apply  now ", "Apply for this job", "APPLY TO THIS POSITION", "I'm interested"]) expect(isApply(text), text).toBe(true);
  for (const text of ["Apply filters", "Apply with LinkedIn", "How to apply", "Submit application", ""]) expect(isApply(text), text).toBe(false);
});

describe("common questions", () => {
  const me = { location: "Toronto, Ontario, Canada", work: "Canada, India", sponsor: "yes", salary: "100k", privacy: true };
  const first = (q: string, details: Record<string, unknown> = me) => answerFor(q, details)?.wants[0] ?? null;

  it("answers work permits from the countries they gave", () => {
    for (const [q, a] of [
      ["Are you legally authorized to work in Canada?", "Yes"],
      ["Will you require sponsorship to work in Canada?", "No"],
      ["Will you need sponsorship now or in the future to work in Portugal?", "Yes"],
      ["Eligibility Requirement: Are you legally authorized to work in the United Kingdom without employer sponsorship, now or in the future?", "No"],
      ["Will you require sponsorship from Anduril for employment now or in the future (e.g, H1B visa)?", "Yes"],
      ["Do you reside in Portugal?", "No"],
      ["Do you currently reside in the United States? (Please note, your answer will not be used, as applicable.)", "No"],
    ]) expect(first(q), q).toBe(a);
    expect(first("Will you now or in the future require visa sponsorship?", { sponsor: "no" })).toBe("No");
  });

  it("leaves what their details don't settle", () => {
    for (const q of [
      "Are you authorized to work in the United States?", "Are you authorized to work in the U.S. and Canada?", "In what countries do you have the unrestricted right to work?",
      "Do you reside in Portugal and have work authorization to work in Portugal?", "Do you reside within the London Metropolitan Area?", "What is your sponsorship status?",
      "CLEARANCE ELIGIBILITY - This position requires eligibility to obtain and maintain a U.S. security clearance.", "Are you authorized to work in the U.S., and will you require sponsorship?",
      "SMS Consent: I consent to messages under the privacy policy", "Do you consent to biometric processing of your personal data?", "Would you work with us?",
    ]) expect(first(q), q).toBeNull();
    expect(first("Are you authorized to work in Canada?", {})).toBeNull();
    expect(first("Is your right to work based (now or in the future) on obtaining a visa, work permit or equivalent?", { sponsor: "no" })).toBeNull();
    expect(first("Do you have the legal right to perform this role in the country in which you are applying?", { sponsor: "no" })).toBe("Yes");
    expect(first("I have read the privacy notice and agree", { ...me, privacy: false })).toBeNull();
  });

  it("answers the rest", () => {
    expect(first("How did you hear about this job?")).toBe("Reblet");
    expect(first("What are your base salary expectations?")).toBe("100k");
    expect(first("What is your current salary?")).toBeNull();
    expect(first("CLO Virtual Fashion has my consent to retain my data for the purpose of considering me")).toBe("Yes");
  });

  it("finds the option", () => {
    expect(matchOption({ wants: ["Canada"], exact: true }, ["Cameroon +237", "Canada +1"])).toBe(1);
    expect(matchOption({ wants: ["No"] }, ["Yes, I need it", "No, I don't", "Not sure"])).toBe(1);
    expect(matchOption({ wants: ["Yes"], strict: true }, ["Yes, with a visa", "No"])).toBe(-1);
    expect(matchOption({ wants: ["Yes"] }, ["Yes, a citizen", "Yes, on a permit", "No"])).toBe(-1);
    expect(matchOption({ wants: ["Reblet", "Job board", "Other"] }, ["LinkedIn", "Other"])).toBe(1);
  });

  it("keeps an answer about one company for that company", () => {
    expect(memoryKey("Years of Python *", "a/x")).toBe("years of python");
    expect(memoryKey("Have you worked for us before?", "a/x")).toBe("a/x have you worked for us before?");
    for (const q of ["Gender", "Why do you want this job?", "Are you a veteran?"]) expect(memoryKey(q, "a/x")).toBeNull();
  });
});
