import { describe, expect, it } from "vitest";
import { inDailyFeeds, parsePriority, validateCompany } from "../registry";

describe("parsePriority", () => {
  it("reads names and hours, and defaults to standard", () => {
    expect(parsePriority("")).toBe("standard");
    expect(parsePriority("High")).toBe("high");
    expect(parsePriority("12")).toBe("medium");
    expect(parsePriority("6h")).toBe("high");
    expect(parsePriority("24 hours")).toBe("standard");
    expect(parsePriority("low")).toBe("standard");
    expect(parsePriority("hourly")).toBeNull();
    expect(parsePriority("3")).toBeNull();
  });
});

describe("validateCompany", () => {
  it("tidies a company and detects its job board", () => {
    const r = validateCompany({ name: "  Hugging   Face ", careerPageUrl: "apply.workable.com/huggingface/?utm_source=x", priority: "medium" });
    expect(r).toEqual({
      ok: true,
      value: {
        name: "Hugging Face",
        website: "",
        domain: "",
        careerPageUrl: "https://apply.workable.com/huggingface",
        careerPageType: "workable",
        atsToken: "huggingface",
        priority: "medium",
        frequencyHours: 12,
        notes: "",
      },
    });
  });

  it("takes the company's domain from its own career page or website", () => {
    const own = validateCompany({ name: "Acme", careerPageUrl: "https://www.acme.io/careers" });
    expect(own.ok && own.value.domain).toBe("acme.io");
    const hosted = validateCompany({ name: "Acme", careerPageUrl: "https://jobs.lever.co/acme", website: "https://acme.io" });
    expect(hosted.ok && hosted.value.domain).toBe("acme.io");
  });

  it("explains what's wrong", () => {
    expect(validateCompany({ careerPageUrl: "https://acme.io/jobs" })).toEqual({ ok: false, error: "Company name is missing." });
    expect(validateCompany({ name: "Acme" })).toEqual({ ok: false, error: "Career page address is missing." });
    expect(validateCompany({ name: "Acme", careerPageUrl: "http://localhost/jobs" }).ok).toBe(false);
    expect(validateCompany({ name: "Acme", careerPageUrl: "https://acme.io/jobs", website: "nope nope" }).ok).toBe(false);
    expect(validateCompany({ name: "Acme", careerPageUrl: "https://acme.io/jobs", priority: "hourly" }).ok).toBe(false);
    expect(validateCompany({ name: "x".repeat(121), careerPageUrl: "https://acme.io/jobs" }).ok).toBe(false);
  });
});

describe("inDailyFeeds", () => {
  it("knows the job boards the daily feeds already read", () => {
    expect(inDailyFeeds("greenhouse", "stripe")).toBe(true);
    expect(inDailyFeeds("greenhouse", "Stripe")).toBe(true);
    expect(inDailyFeeds("lever", "stripe")).toBe(false);
    expect(inDailyFeeds("unknown", "")).toBe(false);
  });
});
