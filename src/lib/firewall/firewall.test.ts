import { beforeEach, describe, expect, it } from "vitest";
import { inspect, refuse, TRAP_PATH, type Request } from "@/lib/firewall";
import { claimedCrawler, forgetCrawlerLists, isRealCrawler } from "@/lib/firewall/crawlers";
import { inRange, neighbourhood, parseIp, parseRange } from "@/lib/firewall/ip";
import { forgetEverything, overLimit, worthLogging } from "@/lib/firewall/memory";

const NOW = Date.UTC(2026, 11, 14, 12);
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const FIREFOX = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:146.0) Gecko/20100101 Firefox/146.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const GOOGLEBOT = "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const BINGBOT = "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)";
const META = "meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)";
const PERPLEXITY = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)";

// What a real Chrome sends.
const browser = { secFetchMode: "navigate", secChUa: '"Chromium";v="156", "Google Chrome";v="156"', acceptLanguage: "en-US,en;q=0.9" };
const person = (v: Partial<Request> = {}): Request => ({ path: "/jobs/x", ip: "99.229.10.4", country: "US", userAgent: CHROME, ...browser, isPageLoad: true, now: NOW, ...v });

// Google's and Bing's lists, as their sites serve them.
const LISTS: Record<string, unknown> = {
  "common-crawlers.json": { prefixes: [{ ipv4Prefix: "66.249.64.0/27" }, { ipv6Prefix: "2001:4860:4801:10::/64" }] },
  "special-crawlers.json": { prefixes: [{ ipv4Prefix: "66.249.90.64/27" }] },
  "user-triggered-fetchers.json": { prefixes: [] },
  "user-triggered-fetchers-google.json": { prefixes: [] },
  "bingbot.json": { prefixes: [{ ipv4Prefix: "157.55.39.0/24" }] },
};
let downloads = 0;
const fetcher = async (url: string) => {
  downloads++;
  const body = LISTS[url.split("/").pop()!];
  return { ok: body !== undefined, json: async () => body };
};
const down = async () => ({ ok: false, json: async () => null });

beforeEach(() => {
  forgetEverything();
  forgetCrawlerLists();
  downloads = 0;
});

describe("addresses", () => {
  it("reads IPv4, IPv6 and IPv4 written as IPv6", () => {
    expect(parseIp("66.249.64.5")).toEqual({ v: 4, n: BigInt(0x42f94005) });
    expect(parseIp("::ffff:66.249.64.5")).toEqual({ v: 4, n: BigInt(0x42f94005) });
    expect(parseIp("2001:4860:4801:10::1")?.v).toBe(6);
    expect(parseIp("::1")).toEqual({ v: 6, n: BigInt(1) });
    for (const bad of ["", "300.1.1.1", "1.2.3", "1::2::3", "zz::1", "1:2:3:4:5:6:7:8:9"]) expect(parseIp(bad)).toBeNull();
  });

  it("tells whether an address is inside a range", () => {
    const r = parseRange("66.249.64.0/27")!;
    expect(inRange(parseIp("66.249.64.31")!, r)).toBe(true);
    expect(inRange(parseIp("66.249.64.32")!, r)).toBe(false);
    expect(inRange(parseIp("2001:4860:4801:10::abcd")!, parseRange("2001:4860:4801:10::/64")!)).toBe(true);
    expect(inRange(parseIp("2001:4860:4801:11::1")!, parseRange("2001:4860:4801:10::/64")!)).toBe(false);
    expect(parseRange("1.2.3.4/33")).toBeNull();
  });

  it("groups an address with its neighbours", () => {
    expect(neighbourhood("43.172.196.203")).toBe(neighbourhood("43.172.196.9"));
    expect(neighbourhood("43.172.196.203")).not.toBe(neighbourhood("43.172.197.203"));
    expect(neighbourhood("2001:db8:1:2::5")).toBe(neighbourhood("2001:db8:1:2:ffff::1"));
  });
});

describe("fixed rules", () => {
  it("lets people and search engines through", () => {
    expect(refuse(person())).toBeNull();
    expect(refuse(person({ userAgent: FIREFOX, secChUa: "" }))).toBeNull();
    expect(refuse(person({ userAgent: IPHONE, country: "CA", secFetchMode: "", secChUa: "" }))).toBeNull();
    expect(refuse(person({ userAgent: GOOGLEBOT, secFetchMode: "", secChUa: "", acceptLanguage: "" }))).toBeNull();
    expect(refuse(person({ userAgent: META, secFetchMode: "", secChUa: "", acceptLanguage: "" }))).toBeNull();
    expect(refuse(person({ country: "" }))).toBeNull(); // running locally
    expect(refuse(person({ userAgent: CHROME.replace("156", "109") }))).toBeNull(); // old Windows 7 Chrome
  });

  it("refuses scrapers", () => {
    expect(refuse(person({ ip: "43.172.196.203" }))).toBe("blocked address");
    expect(refuse(person({ country: "CN" }))).toBe("country");
    expect(refuse(person({ country: "hk" }))).toBe("country");
    expect(refuse(person({ userAgent: "" }))).toBe("no user agent");
    expect(refuse(person({ userAgent: "python-requests/2.32.3" }))).toBe("tool");
    expect(refuse(person({ userAgent: "Mozilla/5.0 (compatible; Bytespider; spider-feedback@bytedance.com)" }))).toBe("tool");
    expect(refuse(person({ userAgent: CHROME.replace("Chrome/", "HeadlessChrome/") }))).toBe("tool");
    expect(refuse(person({ secChUa: '"HeadlessChrome";v="156"' }))).toBe("tool");
    expect(refuse(person({ userAgent: CHROME.replace("156", "171") }))).toBe("made-up Chrome version");
    // A script that copies Chrome's user agent but none of its other headers.
    expect(refuse(person({ secFetchMode: "", secChUa: "" }))).toBe("fake browser");
    expect(refuse(person({ acceptLanguage: "" }))).toBe("fake browser");
    expect(refuse(person({ userAgent: FIREFOX, secFetchMode: "", secChUa: "" }))).toBe("fake browser");
  });
});

describe("Chrome versions", () => {
  const on = (version: number, day: string) => refuse(person({ userAgent: CHROME.replace("156", String(version)), now: Date.parse(day) }));

  it("lets the current Chrome and its betas in", () => {
    // Real release dates; these people were refused when the rule assumed a new Chrome every four weeks.
    expect(on(160, "2026-12-09")).toBe(null);
    expect(on(160, "2026-12-27")).toBe(null);
    expect(on(164, "2026-12-27")).toBe(null);
    // Two weeks a version from here on.
    expect(on(186, "2027-12-08")).toBe(null);
  });

  it("still refuses versions that can't exist yet", () => {
    expect(on(190, "2026-12-27")).toBe("made-up Chrome version");
    expect(on(999, "2027-12-08")).toBe("made-up Chrome version");
  });

  it("never judges a crawler by the Chrome version it names", () => {
    const googlebot = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/999.0.0.0 Safari/537.36";
    expect(refuse(person({ userAgent: googlebot }))).toBe(null);
  });
});

describe("crawlers", () => {
  it("knows who claims to be Google or Bing", () => {
    expect(claimedCrawler(GOOGLEBOT)).toBe("google");
    expect(claimedCrawler("Mozilla/5.0 (compatible; GoogleOther)")).toBe("google");
    expect(claimedCrawler(BINGBOT)).toBe("bing");
    expect(claimedCrawler(CHROME)).toBeNull();
    expect(claimedCrawler(META)).toBeNull();
  });

  it("checks claims against the published addresses, downloading each list once", async () => {
    expect(await isRealCrawler("google", "66.249.64.5", { now: NOW, fetcher })).toBe(true);
    expect(await isRealCrawler("google", "66.249.90.70", { now: NOW, fetcher })).toBe(true);
    expect(await isRealCrawler("google", "2001:4860:4801:10::9", { now: NOW, fetcher })).toBe(true);
    expect(await isRealCrawler("google", "43.172.1.1", { now: NOW, fetcher })).toBe(false);
    expect(downloads).toBe(4);
    expect(await isRealCrawler("bing", "157.55.39.10", { now: NOW, fetcher })).toBe(true);
    expect(await isRealCrawler("bing", "66.249.64.5", { now: NOW, fetcher })).toBe(false);
    expect(downloads).toBe(5);
  });

  it("lets claims through while a list can't be downloaded, and tries again later", async () => {
    expect(await isRealCrawler("google", "43.172.1.1", { now: NOW, fetcher: down })).toBeNull();
    expect(await isRealCrawler("google", "43.172.1.1", { now: NOW + 11 * 60_000, fetcher })).toBe(false);
  });
});

describe("the whole firewall", () => {
  it("never refuses scheduled jobs, payments or sign-in", async () => {
    for (const path of ["/api/cron/career-pages", "/api/alerts/webhook", "/api/featured-student/webhook", "/api/auth/callback/google"])
      expect(await inspect(person({ path, country: "CN", userAgent: "", ip: "43.172.1.1" }), { fetcher })).toBeNull();
  });

  it("lets a real Googlebot in without limits, and refuses one pretending", async () => {
    const real = person({ userAgent: GOOGLEBOT, ip: "66.249.64.5", ...{ secFetchMode: "", secChUa: "", acceptLanguage: "" } });
    for (let i = 0; i < 200; i++) expect(await inspect(real, { fetcher })).toBeNull();
    expect(await inspect({ ...real, path: TRAP_PATH }, { fetcher })).toBeNull();

    const fake = { ...real, ip: "43.160.1.1" };
    expect(await inspect(fake, { fetcher })).toBe("fake google crawler");
    // Only that request: others on the same address (a shared network) still get in.
    expect(await inspect(person({ ip: "43.160.1.1" }), { fetcher })).toBeNull();
  });

  it("bans whoever opens the bot trap", async () => {
    expect(await inspect(person({ path: TRAP_PATH, ip: "203.0.113.7" }), { fetcher })).toBe("bot trap");
    expect(await inspect(person({ ip: "203.0.113.7" }), { fetcher })).toBe("banned: bot trap");
    expect(await inspect(person({ ip: "203.0.113.7", now: NOW + 30 * 60_000 }), { fetcher })).toBe("banned: bot trap");
    expect(await inspect(person({ ip: "203.0.113.7", now: NOW + 61 * 60_000 }), { fetcher })).toBeNull();
    expect(await inspect(person({ ip: "203.0.113.8" }), { fetcher })).toBeNull();
  });

  it("limits full page loads per neighbourhood, not the site's own navigation", async () => {
    for (let i = 0; i < 40; i++) expect(await inspect(person({ ip: `198.51.100.${i}`, now: NOW + i }), { fetcher })).toBeNull();
    // In-app navigation doesn't count.
    for (let i = 0; i < 100; i++) expect(await inspect(person({ ip: "198.51.100.1", isPageLoad: false, now: NOW + 50 }), { fetcher })).toBeNull();
    expect(await inspect(person({ ip: "198.51.100.77", now: NOW + 60 }), { fetcher })).toBe("too many pages");
    expect(await inspect(person({ ip: "198.51.100.5", isPageLoad: false, now: NOW + 70 }), { fetcher })).toBe("banned: too many pages");
    expect(await inspect(person({ ip: "198.51.101.5", now: NOW + 70 }), { fetcher })).toBeNull();
    // The ban lasts half an hour.
    expect(await inspect(person({ ip: "198.51.100.5", now: NOW + 31 * 60_000 }), { fetcher })).toBeNull();
  });

  it("gives declared crawlers a higher limit", async () => {
    for (let i = 0; i < 120; i++) expect(await inspect(person({ userAgent: PERPLEXITY, ip: "31.13.103.1", now: NOW }), { fetcher })).toBeNull();
    expect(await inspect(person({ userAgent: PERPLEXITY, ip: "31.13.103.1", now: NOW }), { fetcher })).toBe("too many pages");
  });

  it("keeps Meta's search crawler to its budget across all its addresses, without banning it", async () => {
    const meta = (i: number, now: number) => person({ userAgent: META, ip: `31.13.${100 + (i % 20)}.${i % 250}`, now });
    // Ten a minute, from any number of addresses.
    for (let i = 0; i < 10; i++) expect(await inspect(meta(i, NOW), { fetcher })).toBeNull();
    expect(await inspect(meta(10, NOW), { fetcher })).toBe("slow down: meta-webindexer");
    // 250 an hour, spread over the minutes (the refused try above counts toward the hour too).
    let allowed = 10;
    for (let m = 1; m < 60; m++) for (let i = 0; i < 10; i++) if ((await inspect(meta(i, NOW + m * 60_000), { fetcher })) === null) allowed++;
    expect(allowed).toBe(249);
    // Welcome again the next hour; people and other crawlers are never affected.
    expect(await inspect(meta(1, NOW + 3_600_000), { fetcher })).toBeNull();
    expect(await inspect(person({ ip: "31.13.100.1", now: NOW + 30 * 60_000 }), { fetcher })).toBeNull();
    expect(await inspect(person({ userAgent: PERPLEXITY, ip: "31.13.100.2", now: NOW + 30 * 60_000 }), { fetcher })).toBeNull();
  });
});

describe("memory", () => {
  it("counts per minute and per hour", () => {
    const limits = { perMinute: 2, perHour: 3 };
    expect(overLimit("k", limits, NOW)).toBe(false);
    expect(overLimit("k", limits, NOW)).toBe(false);
    expect(overLimit("k", limits, NOW)).toBe(true);
    expect(overLimit("k", limits, NOW + 60_000)).toBe(true); // a new minute, but the fourth this hour
    expect(overLimit("k", limits, NOW + 3_600_000)).toBe(false);
  });

  it("logs each kind of refusal at most every ten minutes", () => {
    expect(worthLogging("a", NOW)).toBe(true);
    expect(worthLogging("a", NOW + 1000)).toBe(false);
    expect(worthLogging("b", NOW + 1000)).toBe(true);
    expect(worthLogging("a", NOW + 10 * 60_000)).toBe(true);
  });
});
