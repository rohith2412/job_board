// The firewall's fixed rules: what a request says about itself (its address, country, user agent and the headers
// every real browser sends) and whether that is enough to refuse it. No memory and no network here.
import { isBlockedIp } from "@/lib/blocked-ips";
import { compileRules, DEFAULT_RULES, matches, type CompiledRules } from "./admin-rules";

const DEFAULTS = compileRules(DEFAULT_RULES);

// Called by servers, not browsers, so they are never refused: the hourly job search and other scheduled jobs,
// Stripe's payment notices, the sign-in callbacks and the firewall's own reports (which need its key).
export function alwaysAllowed(path: string): boolean {
  return (
    path.startsWith("/api/cron/") ||
    path.startsWith("/api/auth/") ||
    path.startsWith("/api/firewall/") ||
    /^\/api\/[^/]+\/webhook\/?$/.test(path)
  );
}

// Scraping tools, headless browsers, and crawlers that ignore robots.txt or only resell the content.
const TOOLS =
  /\b(curl|wget|python-requests|python-urllib|python-httpx|aiohttp|httpx|scrapy|go-http-client|java\/|okhttp|apache-httpclient|axios|node-fetch|undici|libwww-perl|colly|headlesschrome|phantomjs|puppeteer|playwright|selenium|bytespider|petalbot|mj12bot|dataforseobot|blexbot|zoominfobot)\b/i;

// Crawlers and link previews that say who they are. They don't send a browser's headers, so the fake-browser
// checks skip them; Google and Bing are checked against their published addresses instead (crawlers.ts).
export const DECLARED_BOT =
  /bot\b|bot\/|crawler|spider|slurp|facebookexternalhit|meta-externalagent|meta-webindexer|preview|embedly|whatsapp|telegram|discord|slack|twitter|linkedin|pinterest|vercel|lighthouse|pagespeed|google|bing|duckduck|yandex|applebot|perplexity|chatgpt|claude|anthropic|ccbot|amazonbot|feedfetcher|feedly|inoreader|validator/i;

// The newest Chrome that could exist today, with room to spare. Chrome 160 came out on 9 December 2026, and since
// Chrome 153 a new version follows about every two weeks. Betas run ahead of that, and a schedule can speed up again
// (this rule once assumed four weeks and refused everyone on Chrome 160), so the guess is kept eight versions ahead.
export function newestChrome(now: number): number {
  return 160 + Math.floor((now - Date.UTC(2026, 11, 9)) / (14 * 86_400_000)) + 8;
}

export type Visit = {
  path: string;
  ip: string;
  country: string;
  userAgent: string;
  // Headers every current Chrome, Edge and Firefox sends; simple scripts that only copy a browser's user agent
  // leave them out.
  secFetchMode?: string;
  secChUa?: string;
  acceptLanguage?: string;
  now?: number;
  // Blocked addresses and countries from the admin panel (admin-rules.ts); China and Hong Kong until set.
  rules?: CompiledRules;
};

// Why to refuse the request, or null to let it through (as far as these rules can tell).
export function refuse({ path, ip, country, userAgent, secFetchMode = "", secChUa = "", acceptLanguage = "", now = Date.now(), rules = DEFAULTS }: Visit): string | null {
  if (alwaysAllowed(path)) return null;
  if (isBlockedIp(ip) || matches(ip, rules.block)) return "blocked address";
  if (rules.blockCountries.has(country.toUpperCase())) return "country";
  if (!userAgent.trim()) return "no user agent";
  if (TOOLS.test(userAgent) || /headless/i.test(secChUa)) return "tool";

  const chrome = Number(userAgent.match(/\bChrome\/(\d+)\./)?.[1] ?? 0);
  // Crawlers first: Googlebot names a Chrome version too, and it is checked by address instead (crawlers.ts).
  if (DECLARED_BOT.test(userAgent)) return null;
  if (chrome > newestChrome(now)) return "made-up Chrome version";

  // Chrome and Edge 90+ send Sec-Fetch-* and Sec-CH-UA; Firefox 90+ sends Sec-Fetch-*; all send Accept-Language.
  const firefox = Number(userAgent.match(/\bFirefox\/(\d+)\./)?.[1] ?? 0);
  const modern = chrome >= 90 || firefox >= 90;
  if (modern && !secFetchMode && !secChUa) return "fake browser";
  if (modern && !acceptLanguage.trim()) return "fake browser";
  return null;
}
