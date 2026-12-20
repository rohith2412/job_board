import { beforeEach, describe, expect, it } from "vitest";
import { inspect, type Request } from "@/lib/firewall";
import { compileRules, normalizeAddress, normalizeCountry, refreshRules, setRules, currentRules } from "@/lib/firewall/admin-rules";
import { forgetCrawlerLists } from "@/lib/firewall/crawlers";
import { forgetEverything } from "@/lib/firewall/memory";
import { crawlerName, dayOf, forgetReport, recordBlock, recordRequest, takeReport } from "@/lib/firewall/report";

const NOW = Date.UTC(2026, 11, 15, 17); // noon in Toronto
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const browser = { secFetchMode: "navigate", secChUa: '"Google Chrome";v="156"', acceptLanguage: "en-US" };
const person = (v: Partial<Request> = {}): Request => ({ path: "/jobs/x", ip: "99.229.10.4", country: "US", userAgent: CHROME, ...browser, isPageLoad: true, now: NOW, ...v });
const fetcher = async () => ({ ok: true, json: async () => ({ prefixes: [{ ipv4Prefix: "66.249.64.0/27" }] }) });

beforeEach(() => {
  forgetEverything();
  forgetCrawlerLists();
  forgetReport(NOW);
  setRules({});
});

describe("the firewall's report", () => {
  it("names crawlers and leaves browsers alone", () => {
    expect(crawlerName("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toBe("googlebot");
    expect(crawlerName("meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)")).toBe("meta-externalagent");
    expect(crawlerName("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0)")).toBe("perplexitybot");
    expect(crawlerName("facebookexternalhit/1.1")).toBe("facebookexternalhit");
    expect(crawlerName(CHROME)).toBeNull();
  });

  it("counts by day in Toronto time", () => {
    expect(dayOf(Date.UTC(2026, 11, 15, 3))).toBe("2026-12-14"); // 10pm the evening before in Toronto
    expect(dayOf(NOW)).toBe("2026-12-15");
  });

  it("adds up repeats, and sends about every five minutes", () => {
    for (let i = 0; i < 5; i++) recordRequest(NOW + i, null);
    recordRequest(NOW, "googlebot");
    for (let i = 0; i < 3; i++) recordBlock({ reason: "tool", ip: "1.2.3.4", area: "a", country: "CN", userAgent: "curl/8", path: `/jobs/${i}` }, NOW + i);
    recordBlock({ reason: "country", ip: "1.2.3.5", area: "a", country: "CN", userAgent: CHROME, path: "/" }, NOW);
    expect(takeReport(NOW + 30_000)).toBeNull();
    expect(takeReport(NOW + 250_000)).toBeNull();

    const report = takeReport(NOW + 301_000)!;
    expect(report.days["2026-12-15"]).toEqual({ requests: 6, blocked: 4, crawlers: { googlebot: 1 } });
    expect(report.blocks).toHaveLength(2);
    expect(report.blocks.find((b) => b.reason === "tool")).toMatchObject({ count: 3, path: "/jobs/2", first: NOW, last: NOW + 2 });
    // Sent, so nothing is left.
    expect(takeReport(NOW + 700_000)).toBeNull();
  });
});

describe("the admin panel's rules", () => {
  it("accepts addresses, ranges and country codes, and nothing else", () => {
    expect(normalizeAddress(" 1.2.3.4 ")).toBe("1.2.3.4");
    expect(normalizeAddress("1.2.3.0/24")).toBe("1.2.3.0/24");
    expect(normalizeAddress("2001:DB8::/32")).toBe("2001:db8::/32");
    for (const bad of ["", "1.2.3", "hello", "1.2.3.4/40"]) expect(normalizeAddress(bad)).toBeNull();
    expect(normalizeCountry(" ru ")).toBe("RU");
    expect(normalizeCountry("Russia")).toBeNull();
  });

  it("blocks what the admin blocks, and always lets in what they allow", async () => {
    const rules = compileRules({ blockAddresses: ["203.0.113.0/24"], allowAddresses: ["43.172.1.1", "198.51.100.9"], blockCountries: ["RU"] });
    expect(await inspect(person({ ip: "203.0.113.50", rules }))).toBe("blocked address");
    expect(await inspect(person({ country: "RU", rules }))).toBe("country");
    // China is no longer blocked once the admin removes it.
    expect(await inspect(person({ country: "CN", rules }))).toBeNull();
    // Allowed even though the address is on the built-in block list, and even as a tool.
    expect(await inspect(person({ ip: "43.172.1.1", userAgent: "curl/8", rules }))).toBeNull();
    // Allowed addresses are never trapped or limited.
    expect(await inspect(person({ ip: "198.51.100.9", path: "/internal/all-jobs", rules }), { fetcher })).toBeNull();
    for (let i = 0; i < 60; i++) expect(await inspect(person({ ip: "198.51.100.9", rules }), { fetcher })).toBeNull();
  });

  it("keeps China and Hong Kong blocked until the admin says otherwise", async () => {
    expect(await inspect(person({ country: "CN", rules: currentRules() }))).toBe("country");
    expect(await inspect(person({ country: "HK", rules: currentRules() }))).toBe("country");
  });

  it("refreshes from the site at most every five minutes, and keeps the last copy when that fails", async () => {
    let calls = 0;
    const ok = async () => {
      calls++;
      return { ok: true, json: async () => ({ blockAddresses: [], allowAddresses: [], blockCountries: ["RU"] }) };
    };
    await refreshRules("https://x/api/firewall/rules", {}, NOW, ok);
    expect(currentRules().blockCountries.has("RU")).toBe(true);
    expect(refreshRules("https://x/api/firewall/rules", {}, NOW + 30_000, ok)).toBeNull();
    expect(refreshRules("https://x/api/firewall/rules", {}, NOW + 250_000, ok)).toBeNull();
    expect(calls).toBe(1);
    await refreshRules("https://x/api/firewall/rules", {}, NOW + 301_000, async () => {
      throw new Error("down");
    });
    expect(currentRules().blockCountries.has("RU")).toBe(true);
  });
});
