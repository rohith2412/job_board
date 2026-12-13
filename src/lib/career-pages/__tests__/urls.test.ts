import { describe, expect, it } from "vitest";
import { domainOf, isPublicHostname, normalizeUrl } from "../urls";

describe("normalizeUrl", () => {
  it("adds https, lowercases the host and drops the trailing slash and fragment", () => {
    expect(normalizeUrl("Stripe.COM/Jobs/#open")).toBe("https://stripe.com/Jobs");
    expect(normalizeUrl("https://www.example.org/")).toBe("https://www.example.org");
  });

  it("drops tracking parameters and sorts the rest", () => {
    expect(normalizeUrl("https://acme.io/careers?utm_source=x&team=eng&gh_src=abc&b=2")).toBe("https://acme.io/careers?b=2&team=eng");
  });

  it("spells the same page the same way", () => {
    const a = normalizeUrl("https://acme.io/careers/?utm_campaign=y");
    const b = normalizeUrl("acme.io/careers");
    expect(a).toBe(b);
  });

  it("rejects what isn't a public web page", () => {
    for (const bad of ["", "   ", "ftp://acme.io", "javascript:alert(1)", "http://localhost:3000/jobs", "http://10.0.0.1/jobs", "https://[::1]/", "https://user:pw@acme.io", "https://intranet/jobs", "https://jobs.corp", "not a url"]) {
      expect(normalizeUrl(bad), bad).toBeNull();
    }
  });
});

describe("isPublicHostname", () => {
  it("accepts ordinary domains and rejects reserved ones", () => {
    expect(isPublicHostname("careers.google.com")).toBe(true);
    expect(isPublicHostname("xn--80ak6aa92e.com")).toBe(true);
    expect(isPublicHostname("app.local")).toBe(false);
    expect(isPublicHostname("192.168.1.10")).toBe(false);
  });
});

describe("domainOf", () => {
  it("returns the host without www", () => {
    expect(domainOf("https://www.stripe.com/jobs")).toBe("stripe.com");
    expect(domainOf("nonsense")).toBe("");
  });
});
