import { describe, expect, it } from "vitest";
import { refuse } from "@/lib/firewall";

const NOW = Date.UTC(2026, 11, 14);
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const GOOGLEBOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const visit = (v: Partial<Parameters<typeof refuse>[0]>) => refuse({ path: "/jobs/x", ip: "99.229.10.4", country: "US", userAgent: CHROME, now: NOW, ...v });

describe("firewall", () => {
  it("lets people and search engines through", () => {
    expect(visit({})).toBeNull();
    expect(visit({ userAgent: IPHONE, country: "CA" })).toBeNull();
    expect(visit({ userAgent: GOOGLEBOT })).toBeNull();
    expect(visit({ country: "" })).toBeNull(); // running locally
    expect(visit({ userAgent: CHROME.replace("156", "109") })).toBeNull(); // old Windows 7 Chrome
  });

  it("refuses scrapers", () => {
    expect(visit({ ip: "43.172.196.203" })).toBe("blocked address");
    expect(visit({ country: "CN" })).toBe("country");
    expect(visit({ country: "hk" })).toBe("country");
    expect(visit({ userAgent: "" })).toBe("no user agent");
    expect(visit({ userAgent: "python-requests/2.32.3" })).toBe("tool");
    expect(visit({ userAgent: "curl/8.7.1" })).toBe("tool");
    expect(visit({ userAgent: CHROME.replace("Chrome/", "HeadlessChrome/") })).toBe("tool");
    expect(visit({ userAgent: CHROME.replace("156", "171") })).toBe("made-up Chrome version");
  });

  it("never refuses scheduled jobs, payments or sign-in", () => {
    for (const path of ["/api/cron/career-pages", "/api/alerts/webhook", "/api/featured-student/webhook", "/api/auth/callback/google"])
      expect(visit({ path, country: "CN", userAgent: "" })).toBeNull();
    expect(visit({ path: "/api/jobs", userAgent: "" })).toBe("no user agent");
  });
});
