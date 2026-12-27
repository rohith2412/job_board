import { describe, expect, it } from "vitest";
import { inspect } from "./firewall";
import { clientIp, visitorPlace } from "./visitor";

// What Vercel says about a request Cloudflare passed on: Cloudflare's address and location, not the visitor's.
const VIA_CLOUDFLARE = {
  "x-real-ip": "172.68.10.20",
  "x-forwarded-for": "172.68.10.20",
  "x-vercel-ip-country": "US",
  "x-vercel-ip-country-region": "CA",
  "x-vercel-ip-city": "San%20Jose",
};
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const fetcher = (async () => new Response(JSON.stringify({ prefixes: [{ ipv4Prefix: "66.249.64.0/27" }] }))) as unknown as typeof fetch;

const googlebotVisit = (h: Headers) =>
  inspect(
    { path: "/jobs", ip: clientIp(h), country: visitorPlace(h).country, userAgent: GOOGLEBOT, secFetchMode: "", secChUa: "", acceptLanguage: "", isPageLoad: true },
    { fetcher },
  );

describe("visitor", () => {
  it("reads Vercel's headers when Cloudflare isn't in front", () => {
    const h = new Headers({ "x-real-ip": "99.229.10.4", "x-vercel-ip-country": "CA", "x-vercel-ip-country-region": "QC", "x-vercel-ip-city": "Montr%C3%A9al" });
    expect(clientIp(h)).toBe("99.229.10.4");
    expect(visitorPlace(h)).toEqual({ country: "CA", region: "QC", city: "Montréal" });
  });

  it("reads the visitor, not Cloudflare, when Cloudflare is in front", () => {
    const city = String.fromCharCode(...new TextEncoder().encode("Montréal"));
    const h = new Headers({ ...VIA_CLOUDFLARE, "cf-connecting-ip": "2607:fea8::1", "cf-ipcountry": "CA", "cf-region-code": "QC", "cf-ipcity": city });
    expect(clientIp(h)).toBe("2607:fea8::1");
    expect(visitorPlace(h)).toEqual({ country: "CA", region: "QC", city: "Montréal" });
  });

  it("never gives Cloudflare's own location as the visitor's", () => {
    for (const country of ["XX", "T1", ""])
      expect(visitorPlace(new Headers({ ...VIA_CLOUDFLARE, "cf-connecting-ip": "1.2.3.4", "cf-ipcountry": country }))).toEqual({ country: "", region: "", city: "" });
  });

  it("ignores Cloudflare's headers from anyone else", () => {
    const h = new Headers({ "x-real-ip": "43.174.0.1", "x-vercel-ip-country": "SG", "cf-connecting-ip": "66.249.64.5", "cf-ipcountry": "US" });
    expect(clientIp(h)).toBe("43.174.0.1");
    expect(visitorPlace(h).country).toBe("SG");
  });

  it("lets the real Googlebot in through Cloudflare, and still refuses fakes", async () => {
    expect(await googlebotVisit(new Headers({ ...VIA_CLOUDFLARE, "cf-connecting-ip": "66.249.64.5", "cf-ipcountry": "US" }))).toBeNull();
    expect(await googlebotVisit(new Headers({ ...VIA_CLOUDFLARE, "cf-connecting-ip": "43.174.0.1", "cf-ipcountry": "SG" }))).toBe("fake google crawler");
    expect(await googlebotVisit(new Headers({ "x-real-ip": "43.174.0.1", "cf-connecting-ip": "66.249.64.5" }))).toBe("fake google crawler");
  });
});
