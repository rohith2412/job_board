// Google and Bing publish the addresses their crawlers use. A request that claims to be Googlebot or Bingbot but
// comes from anywhere else is a scraper wearing their name, which many do to get past firewalls.
import { inRange, parseIp, parseRange, type Range } from "./ip";

export type Crawler = "google" | "bing";

const LISTS: Record<Crawler, string[]> = {
  google: [
    "https://developers.google.com/static/crawling/ipranges/common-crawlers.json",
    "https://developers.google.com/static/crawling/ipranges/special-crawlers.json",
    "https://developers.google.com/static/crawling/ipranges/user-triggered-fetchers.json",
    "https://developers.google.com/static/crawling/ipranges/user-triggered-fetchers-google.json",
  ],
  bing: ["https://www.bing.com/toolbox/bingbot.json"],
};

export function claimedCrawler(userAgent: string): Crawler | null {
  if (/\b(googlebot|googleother|google-[a-z-]+|[a-z]+-google)\b/i.test(userAgent)) return "google";
  if (/\b(bingbot|bingpreview|adidxbot|msnbot)\b/i.test(userAgent)) return "bing";
  return null;
}

type Fetcher = (url: string) => Promise<{ ok: boolean; json(): Promise<unknown> }>;
const DAY = 86_400_000;
const lists = new Map<Crawler, { ranges: Range[] | null; until: number; loading?: Promise<void> }>();

async function load(crawler: Crawler, fetcher: Fetcher, now: number): Promise<void> {
  try {
    const bodies = await Promise.all(
      LISTS[crawler].map(async (url) => {
        const res = await fetcher(url);
        if (!res.ok) throw new Error(`${url}: ${"status" in res ? res.status : "failed"}`);
        return (await res.json()) as { prefixes?: { ipv4Prefix?: string; ipv6Prefix?: string }[] };
      }),
    );
    const ranges = bodies.flatMap((b) => (b.prefixes ?? []).map((p) => parseRange(p.ipv4Prefix ?? p.ipv6Prefix ?? "")).filter((r): r is Range => r !== null));
    // An empty list would refuse the real crawler, so it counts as not loaded.
    lists.set(crawler, ranges.length ? { ranges, until: now + DAY } : { ranges: null, until: now + DAY / 144 });
  } catch (e) {
    console.warn(`[firewall] couldn't load the ${crawler} crawler list, letting its claims through for 10 minutes:`, e instanceof Error ? e.message : e);
    lists.set(crawler, { ranges: null, until: now + DAY / 144 });
  }
}

const defaultFetcher: Fetcher = (url) => fetch(url, { cache: "no-store", signal: AbortSignal.timeout(2500) });

// True if the address is one of the crawler's, false if it isn't, null if its list couldn't be loaded (then the
// request is let through rather than risk refusing the real crawler).
export async function isRealCrawler(crawler: Crawler, ip: string, { now = Date.now(), fetcher = defaultFetcher }: { now?: number; fetcher?: Fetcher } = {}): Promise<boolean | null> {
  let entry = lists.get(crawler);
  if (!entry || entry.until <= now) {
    // One download at a time, shared by every request waiting on it.
    if (!entry?.loading) {
      const loading = load(crawler, fetcher, now);
      lists.set(crawler, { ranges: entry?.ranges ?? null, until: entry?.until ?? 0, loading });
    }
    await lists.get(crawler)!.loading;
    entry = lists.get(crawler)!;
  }
  if (!entry.ranges) return null;
  const parsed = parseIp(ip);
  return parsed ? entry.ranges.some((r) => inRange(parsed, r)) : false;
}

// For tests: forget the downloaded lists.
export function forgetCrawlerLists(): void {
  lists.clear();
}
