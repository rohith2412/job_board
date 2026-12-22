import { expect, it, vi } from "vitest";
import { HiringInbox } from "@/models/HiringInbox";

vi.mock("@/lib/mongodb", () => ({ connectDB: async () => {} }));
vi.mock("@/lib/data", () => ({ getLogosFor: async () => ({}) }));
const { pack, postInboxes, unpack } = await import("@/lib/hiring-inboxes");

it("a listed email can't be a person's own address", async () => {
  await expect(new HiringInbox({ email: "jane.doe@example.com", kind: "person", company: "Example" }).validate()).rejects.toThrow(/kind/);
});

it("a job post's email comes with that post's jobs only, and goes when they close", () => {
  const job = (slug: string, company = "Acme") => ({ slug, company, title: slug, location: "Berlin, Germany" });
  const post = (slug: string, ...emails: string[]) => ({ slug, emails: emails.map((email) => ({ email, kind: "person" as const })) });
  const rows = postInboxes(
    [post("nurse", "jane@acme.com", "0821-34500-40karriere@acme.com"), post("cook", "Jane@acme.com"), post("closed", "bob@acme.com"), post("clerk", "careers@acme.com", "logo@2x.png")],
    [job("nurse"), job("cook"), job("clerk"), job("other")],
    new Set(["careers@acme.com"]),
  );
  expect(rows.map((r) => [r.email, r.kind, r.company, r.jobs.map((j) => j.slug)])).toEqual([
    ["jane@acme.com", "person", "Acme", ["nurse", "cook"]],
    ["karriere@acme.com", "hiring", "Acme", ["nurse"]],
  ]);
});

it("the saved list reads back as it was, much smaller", () => {
  const list = Array.from({ length: 200 }, (_, i) => ({ email: `careers@company${i}.com`, kind: "hiring" as const, company: `Company ${i}`, logo: "", industry: "Education", jobs: [{ slug: `teacher-${i}`, title: "Lehrer für Mathe – 東京", field: "education", countries: ["Germany"], intern: false }] }));
  const packed = pack(list);
  expect(unpack(packed)).toEqual(list);
  expect(packed.length).toBeLessThan(JSON.stringify(list).length / 5);
});
