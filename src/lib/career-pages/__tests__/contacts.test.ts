import { describe, expect, it } from "vitest";
import { contactsIn } from "../contacts";

describe("emails in a job post", () => {
  it("keeps the ones for applicants", () => {
    expect(contactsIn("Send your CV to Careers@Acme.com.\nQuestions? Ask jane.doe@acme.co.uk, or info@acme.com!")).toEqual([
      { email: "careers@acme.com", kind: "hiring" },
      { email: "jane.doe@acme.co.uk", kind: "person" },
      { email: "info@acme.com", kind: "general" },
    ]);
    expect(contactsIn("Bewerbung an bewerbung@firma.de (Frau Muster)")).toEqual([{ email: "bewerbung@firma.de", kind: "hiring" }]);
    expect(contactsIn("Mail us: jobs@acme.com, jobs@acme.com")).toHaveLength(1);
  });

  it("leaves out addresses given for something else", () => {
    for (const text of [
      "If you need a reasonable accommodation because of a disability, email talent@acme.com.",
      "accommodations@acme.com",
      "Écrivez à raisonnableaccommodations@acme.com",
      "If something seems off, or an unexpected third party contacts you, reach out to careers@acme.com",
      "We keep your resume unless you ask us to remove it: careers@acme.com",
      "Read how we use your personal data or write to people@acme.com",
      "Beware of scams: our recruiters only write from recruiting@acme.com",
      "We don't accept unsolicited resumes from staffing agencies. Contact hr@acme.com.",
      "privacy@acme.com no-reply@acme.com you@example.com jobs@us.greenhouse.io",
      "Follow @acme on X, pay is 50@hour",
    ])
      expect(contactsIn(text), text).toEqual([]);
  });

  it("only looks at the paragraph the address is in", () => {
    expect(contactsIn("We provide accommodations to people with disabilities.\n\nApply: jobs@acme.com")).toEqual([{ email: "jobs@acme.com", kind: "hiring" }]);
  });
});
