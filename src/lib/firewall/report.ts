// What the firewall saw, gathered in memory and sent to the database about every five minutes (see
// src/app/api/firewall/report), so a flood of blocked requests costs one small write, not one write each.

export type BlockEntry = {
  day: string;
  reason: string;
  ip: string;
  area: string;
  country: string;
  userAgent: string;
  path: string;
  count: number;
  first: number;
  last: number;
};
export type DayTotals = { requests: number; blocked: number; crawlers: Record<string, number> };
export type Report = { blocks: BlockEntry[]; days: Record<string, DayTotals> };

const MAX_BLOCKS = 500;
// Every five minutes per server (each send is a request to the site and a database write), or sooner when many
// blocks are waiting.
const SEND_EVERY = 5 * 60_000;

// Days are counted in Toronto time, like the admin's analytics.
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" });
export const dayOf = (t: number) => dayFmt.format(new Date(t));

let blocks = new Map<string, BlockEntry>();
let days = new Map<string, DayTotals>();
let lastSent = Date.now();

// A short, stable name for a crawler that says who it is ("googlebot", "meta-externalagent"), or null for browsers.
export function crawlerName(userAgent: string): string | null {
  const named = userAgent.match(/\b(meta-externalagent|meta-webindexer|facebookexternalhit|googleother|google-[a-z-]+|chatgpt-user|oai-searchbot|perplexity-user|whatsapp|vercel-[a-z-]+)\b/i);
  if (named) return named[1].toLowerCase();
  const bot = userAgent.match(/\b([a-z0-9-]*(?:bot|spider|crawler))\b/i);
  return bot ? bot[1].toLowerCase() : null;
}

function totalsFor(day: string): DayTotals {
  let t = days.get(day);
  if (!t) days.set(day, (t = { requests: 0, blocked: 0, crawlers: {} }));
  return t;
}

// Every request the firewall checked; crawler is its crawlerName when it was let in.
export function recordRequest(now: number, crawler: string | null): void {
  const t = totalsFor(dayOf(now));
  t.requests++;
  if (crawler) t.crawlers[crawler] = (t.crawlers[crawler] ?? 0) + 1;
}

export function recordBlock(b: Omit<BlockEntry, "day" | "count" | "first" | "last">, now: number): void {
  const day = dayOf(now);
  totalsFor(day).blocked++;
  const userAgent = b.userAgent.slice(0, 300);
  const key = `${day}|${b.reason}|${b.ip}|${userAgent}`;
  const seen = blocks.get(key);
  if (seen) {
    seen.count++;
    seen.last = now;
    seen.path = b.path.slice(0, 200);
  } else if (blocks.size < MAX_BLOCKS) {
    blocks.set(key, { ...b, userAgent, path: b.path.slice(0, 200), day, count: 1, first: now, last: now });
  }
}

// The report to send now, or null: about every five minutes, sooner if many different blocks piled up.
export function takeReport(now: number): Report | null {
  if (now - lastSent < SEND_EVERY && blocks.size < MAX_BLOCKS * 0.6) return null;
  lastSent = now;
  if (!days.size) return null;
  const report = { blocks: [...blocks.values()], days: Object.fromEntries(days) };
  blocks = new Map();
  days = new Map();
  return report;
}

// For tests: forget everything gathered.
export function forgetReport(now = Date.now()): void {
  blocks = new Map();
  days = new Map();
  lastSent = now;
}
