import { describe, expect, it } from "vitest";
import "./match.js";

const { matchField, matchPlace, isApply } = (globalThis as unknown as {
  rebletMatch: { matchField: (f: { id?: string; name?: string; autocomplete?: string; label?: string }) => string | null; isApply: (text: string) => boolean; matchPlace: (saved: string, options: string[]) => number };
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
      ["LinkedIn Profile", "linkedin"], ["LinkedIn Profile URL *", "linkedin"], ["What is your LinkedIn URL?", "linkedin"], ["GitHub (optional)", "github"],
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
