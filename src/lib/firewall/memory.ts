// What the firewall remembers between requests: how many pages each neighbourhood of addresses opened lately,
// and who is banned for a while. It lives in the server's memory, so each running copy of the site keeps its own;
// that is enough to stop a scraper that hammers the site, and it costs no database calls.

const MAX_KEYS = 20_000;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type Count = { minute: number; inMinute: number; hour: number; inHour: number };
const counts = new Map<string, Count>();
const bans = new Map<string, { until: number; reason: string }>();
const logged = new Map<string, number>();

// Drops the oldest tenth when a map gets too big, so a flood of addresses can't use up the memory.
function keepSmall(map: Map<string, unknown>) {
  if (map.size <= MAX_KEYS) return;
  let drop = Math.ceil(MAX_KEYS / 10);
  for (const key of map.keys()) {
    map.delete(key);
    if (--drop === 0) break;
  }
}

export function banFor(key: string, reason: string, ms: number, now = Date.now()): void {
  if (!key) return;
  bans.delete(key);
  bans.set(key, { until: now + ms, reason });
  keepSmall(bans);
}

// The reason a key is banned, or null.
export function bannedReason(key: string, now = Date.now()): string | null {
  const ban = key ? bans.get(key) : undefined;
  if (!ban) return null;
  if (ban.until <= now) {
    bans.delete(key);
    return null;
  }
  return ban.reason;
}

export type Limits = { perMinute: number; perHour: number };

// Counts one page load for the key; true once it has gone over either limit.
export function overLimit(key: string, limits: Limits, now = Date.now()): boolean {
  if (!key) return false;
  const minute = Math.floor(now / MINUTE);
  const hour = Math.floor(now / HOUR);
  const c = counts.get(key) ?? { minute, inMinute: 0, hour, inHour: 0 };
  if (c.minute !== minute) Object.assign(c, { minute, inMinute: 0 });
  if (c.hour !== hour) Object.assign(c, { hour, inHour: 0 });
  c.inMinute++;
  c.inHour++;
  counts.delete(key);
  counts.set(key, c);
  keepSmall(counts);
  return c.inMinute > limits.perMinute || c.inHour > limits.perHour;
}

// True at most once every ten minutes per key, so a flood of refusals doesn't flood the logs.
export function worthLogging(key: string, now = Date.now()): boolean {
  const last = logged.get(key);
  if (last !== undefined && now - last < 10 * MINUTE) return false;
  logged.delete(key);
  logged.set(key, now);
  keepSmall(logged);
  return true;
}

// For tests: forget everything.
export function forgetEverything(): void {
  counts.clear();
  bans.clear();
  logged.clear();
}
