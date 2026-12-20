// The rules set in the admin panel's Firewall tab: addresses to block, addresses never to block (like your own),
// and countries to block. The firewall keeps a copy and refreshes it from the site's API every minute, so a change
// reaches every running copy of the site within about a minute.
import { inRange, parseIp, parseRange, type Range } from "./ip";

export type AdminRules = { blockAddresses: string[]; allowAddresses: string[]; blockCountries: string[] };
export type CompiledRules = { blockCountries: Set<string>; block: Range[]; allow: Range[] };

// Until the admin changes them: China and Hong Kong, where nearly all "visitors" were scrapers (December 2026).
export const DEFAULT_RULES: AdminRules = { blockAddresses: [], allowAddresses: [], blockCountries: ["CN", "HK"] };

// "1.2.3.4", "1.2.3.0/24" or an IPv6 address or range; null if it isn't one.
export function normalizeAddress(raw: string): string | null {
  const s = raw.trim();
  return parseRange(s) ? s.toLowerCase() : null;
}

export function normalizeCountry(raw: string): string | null {
  const s = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(s) ? s : null;
}

export function compileRules(r: Partial<AdminRules>): CompiledRules {
  const ranges = (list: unknown) => (Array.isArray(list) ? list : []).map((a) => parseRange(String(a))).filter((x): x is Range => x !== null);
  return {
    blockCountries: new Set((Array.isArray(r.blockCountries) ? r.blockCountries : DEFAULT_RULES.blockCountries).map((c) => String(c).toUpperCase())),
    block: ranges(r.blockAddresses),
    allow: ranges(r.allowAddresses),
  };
}

export function matches(ip: string, ranges: Range[]): boolean {
  if (!ranges.length) return false;
  const parsed = parseIp(ip);
  return Boolean(parsed) && ranges.some((r) => inRange(parsed!, r));
}

// The copy the firewall uses, and when to fetch a fresh one.
let current = compileRules(DEFAULT_RULES);
let freshUntil = 0;
let loading: Promise<void> | null = null;

export const currentRules = () => current;

type Fetcher = (url: string, init: RequestInit) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

// Starts a refresh when the copy is over five minutes old (or never loaded); returns it so the caller can let it finish
// after answering, or null when nothing needs doing. Requests never wait for it.
export function refreshRules(url: string, headers: Record<string, string>, now: number, fetcher: Fetcher = fetch): Promise<void> | null {
  if (loading || now < freshUntil) return null;
  // Every five minutes per server: each refresh is a request to the site itself and a database read.
  freshUntil = now + 5 * 60_000;
  loading = (async () => {
    try {
      const res = await fetcher(url, { headers, cache: "no-store", signal: AbortSignal.timeout(3000) });
      if (res.ok) current = compileRules((await res.json()) as Partial<AdminRules>);
    } catch {
      // Keep the last copy; try again in five minutes.
    } finally {
      loading = null;
    }
  })();
  return loading;
}

// For tests.
export function setRules(r: Partial<AdminRules>): void {
  current = compileRules(r);
  freshUntil = 0;
}
