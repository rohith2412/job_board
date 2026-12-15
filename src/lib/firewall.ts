// Reblet's own firewall: decides, before any page or API route runs, whether a request is a scraper to refuse.
// It is called from src/proxy.ts. Real browsers and search engines pass; tools, fake browsers and the countries
// where the scrapers run get a 403.
import { isBlockedIp } from "@/lib/blocked-ips";

// Countries whose visits were nearly all scrapers (December 2026: about 72% of "visitors" came from China, with
// no referrer, Windows desktop, one job page per visit). The jobs are in the US and Canada.
const BLOCKED_COUNTRIES = new Set(["CN", "HK"]);

// Called by servers, not browsers, so they are never refused: the hourly job search and other scheduled jobs,
// Stripe's payment notices and the sign-in callbacks.
function alwaysAllowed(path: string): boolean {
  return path.startsWith("/api/cron/") || path.startsWith("/api/auth/") || /^\/api\/[^/]+\/webhook\/?$/.test(path);
}

// Scraping tools and headless browsers, which say so in their user agent.
const TOOLS =
  /\b(curl|wget|python-requests|python-urllib|python-httpx|aiohttp|httpx|scrapy|go-http-client|java\/|okhttp|apache-httpclient|axios|node-fetch|undici|libwww-perl|colly|headlesschrome|phantomjs|puppeteer|playwright|selenium)\b/i;

// The newest Chrome that exists today, a little ahead: Chrome 143 came out on 2 December 2025 and a new version
// follows every four weeks. Betas run up to three versions ahead.
function newestChrome(now: number): number {
  return 143 + Math.floor((now - Date.UTC(2025, 11, 2)) / (28 * 86_400_000)) + 3;
}

export type Visit = { path: string; ip: string; country: string; userAgent: string; now?: number };

// Why to refuse the request, or null to let it through.
export function refuse({ path, ip, country, userAgent, now = Date.now() }: Visit): string | null {
  if (alwaysAllowed(path)) return null;
  if (isBlockedIp(ip)) return "blocked address";
  if (BLOCKED_COUNTRIES.has(country.toUpperCase())) return "country";
  if (!userAgent.trim()) return "no user agent";
  if (TOOLS.test(userAgent)) return "tool";
  const chrome = userAgent.match(/\bChrome\/(\d+)\./);
  if (chrome && Number(chrome[1]) > newestChrome(now)) return "made-up Chrome version";
  return null;
}
