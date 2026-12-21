// Reblet's firewall. src/proxy.ts asks it about every page and API request before any work is done; it answers
// with a reason to refuse, or null. Layers, in order:
//   1. Never refused: scheduled jobs, Stripe's payment notices, sign-in callbacks, and addresses on the admin
//      panel's "always allow" list.
//   2. Bans: addresses caught earlier by the bot trap or the page limits.
//   3. Fixed rules (rules.ts): blocked addresses and countries, scraping tools, made-up browsers.
//   4. Crawlers that claim to be Google or Bing must come from Google's or Bing's published addresses. Only that
//      request is refused, not the address: one fake claim from a shared network shouldn't lock everyone out.
//   5. The bot trap: a link hidden from people and forbidden to crawlers by robots.txt. Only scrapers follow it.
//   6. Crawler budgets: crawlers we want, but that reread every page every day, get a number of pages an hour across
//      all their addresses. Past it they're told to come back later (429), never banned.
//   7. Page limits: too many full page loads from one neighbourhood of addresses in a minute or an hour.
// FIREWALL_MODE=log (in Vercel's environment variables) only logs what would be refused; FIREWALL_MODE=off turns
// the firewall off. Refusals show in Vercel's logs as lines starting with "[firewall]".
import { matches } from "./admin-rules";
import { claimedCrawler, isRealCrawler } from "./crawlers";
import { neighbourhood } from "./ip";
import { bannedReason, banFor, overLimit, type Limits } from "./memory";
import { alwaysAllowed, DECLARED_BOT, refuse, type Visit } from "./rules";
import { TRAP_PATH } from "./trap";

export { worthLogging } from "./memory";
export { refuse, type Visit } from "./rules";
export { TRAP_PATH } from "./trap";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

// Full page loads (not the small requests the site makes while you click around). People rarely open more than a
// few a minute; a whole office or campus behind one address still stays well under these.
const PEOPLE: Limits = { perMinute: 40, perHour: 400 };
const DECLARED_BOTS: Limits = { perMinute: 120, perHour: 3000 };

// Meta AI's search crawler read all of Reblet's ~21,000 pages more than once a day (30,000+ visits a day in Dec 2026,
// six times Googlebot), and every page it opens that isn't cached is a billed render. 250 an hour is up to 6,000 a day
// for each running copy of the site: still the whole site every few days. Its robots.txt entry asks it to wait too.
const BUDGETS: { name: string; agent: RegExp; limits: Limits }[] = [
  { name: "meta-webindexer", agent: /meta-webindexer/i, limits: { perMinute: 10, perHour: 250 } },
];
// The start of the reason given to a crawler over its budget; src/proxy.ts answers it with 429, not 403.
export const SLOW_DOWN = "slow down";

export type FirewallMode = "block" | "log" | "off";
export function firewallMode(): FirewallMode {
  const mode = process.env.FIREWALL_MODE;
  return mode === "log" || mode === "off" ? mode : "block";
}

export type Request = Visit & {
  // A full page load: a GET for a page, not an API call or the site's own in-app navigation.
  isPageLoad: boolean;
};

export async function inspect(r: Request, options: Parameters<typeof isRealCrawler>[2] = {}): Promise<string | null> {
  const now = r.now ?? Date.now();
  if (alwaysAllowed(r.path)) return null;
  if (r.rules && matches(r.ip, r.rules.allow)) return null;

  const area = neighbourhood(r.ip);
  const banned = bannedReason(r.ip, now) ?? bannedReason(area, now);
  if (banned) return `banned: ${banned}`;

  const fixed = refuse({ ...r, now });
  if (fixed) return fixed;

  const crawler = claimedCrawler(r.userAgent);
  if (crawler) {
    const real = await isRealCrawler(crawler, r.ip, { ...options, now });
    if (real === false) return `fake ${crawler} crawler`;
    // A real Google or Bing crawler is never trapped or limited.
    if (real === true) return null;
  }

  if (r.path === TRAP_PATH || r.path.startsWith(`${TRAP_PATH}/`)) {
    banFor(r.ip, "bot trap", HOUR, now);
    return "bot trap";
  }

  const budget = BUDGETS.find((b) => b.agent.test(r.userAgent));
  if (budget && overLimit(`crawler:${budget.name}`, budget.limits, now)) return `${SLOW_DOWN}: ${budget.name}`;

  if (r.isPageLoad && overLimit(area, DECLARED_BOT.test(r.userAgent) ? DECLARED_BOTS : PEOPLE, now)) {
    banFor(area, "too many pages", 30 * MINUTE, now);
    return "too many pages";
  }
  return null;
}
