import { BOT_TOKEN, defaultDeps, safeGet, type Deps } from "./http";

// robots.txt as RFC 9309 reads it: the group for our name (or "*"), the longest matching rule wins, Allow wins a
// tie, "*" matches anything and "$" ends a pattern.

type Rule = { allow: boolean; pattern: string; re: RegExp };
export type Robots = { rules: Rule[]; crawlDelaySec: number | null };

function compile(pattern: string) {
  const anchored = pattern.endsWith("$");
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${body}${anchored ? "$" : ""}`);
}

export function parseRobots(text: string, token = BOT_TOKEN): Robots {
  type Group = { agents: string[]; rules: Rule[]; delay: number | null };
  const groups: Group[] = [];
  let current: Group | null = null;
  let inAgents = false;
  for (const rawLine of text.split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === "user-agent") {
      if (!current || !inAgents) {
        current = { agents: [], rules: [], delay: null };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (!current) continue;
    if ((field === "allow" || field === "disallow") && value) current.rules.push({ allow: field === "allow", pattern: value, re: compile(value) });
    if (field === "crawl-delay") {
      const n = Number(value);
      if (Number.isFinite(n) && n >= 0) current.delay = n;
    }
  }
  // Groups naming us are combined; only when none does are the "*" groups used.
  const named = groups.filter((g) => g.agents.some((a) => a !== "*" && a !== "" && token.includes(a)));
  const chosen = named.length ? named : groups.filter((g) => g.agents.includes("*"));
  const delays = chosen.map((g) => g.delay).filter((d): d is number => d !== null);
  return { rules: chosen.flatMap((g) => g.rules), crawlDelaySec: delays.length ? Math.min(Math.max(...delays), 60) : null };
}

export function isAllowed(robots: Robots, url: string) {
  let target: string;
  try {
    const u = new URL(url);
    target = `${u.pathname}${u.search}`;
  } catch {
    return false;
  }
  if (target === "/robots.txt") return true;
  let best: Rule | null = null;
  for (const rule of robots.rules) {
    if (!rule.re.test(target)) continue;
    if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow && !best.allow)) best = rule;
  }
  return best ? best.allow : true;
}

export type RobotsVerdict =
  | { allowed: true; crawlDelaySec: number | null }
  | { allowed: false; reason: "robots_disallowed" | "robots_unavailable" | "unsafe_target"; error: string };

const ALLOW_ALL: Robots = { rules: [], crawlDelaySec: null };
const CACHE_MS = 6 * 3_600_000;
// A site that couldn't serve robots.txt is asked again sooner.
const UNAVAILABLE_CACHE_MS = 15 * 60_000;
const cache = new Map<string, { at: number; robots: Robots | "unavailable"; error: string; unsafe?: boolean }>();

export function clearRobotsCache() {
  cache.clear();
}

// Whether we may fetch `url`. robots.txt is read once per site and kept for 6 hours. A missing file (4xx) allows
// everything; a site that can't serve it (5xx or no answer) is treated as closed for now, as RFC 9309 asks.
export async function robotsVerdict(url: string, deps: Deps = defaultDeps): Promise<RobotsVerdict> {
  const origin = new URL(url).origin;
  let entry = cache.get(origin);
  if (!entry || Date.now() - entry.at > (entry.robots === "unavailable" ? UNAVAILABLE_CACHE_MS : CACHE_MS)) {
    const res = await safeGet(`${origin}/robots.txt`, { timeoutMs: 10_000, maxBytes: 500_000 }, deps);
    if (!res.ok) {
      entry = res.reason === "unsafe_target" ? { at: Date.now(), robots: "unavailable", error: res.error, unsafe: true } : { at: Date.now(), robots: "unavailable", error: `robots.txt: ${res.error}` };
    } else if (res.status >= 500) {
      entry = { at: Date.now(), robots: "unavailable", error: `robots.txt answered ${res.status}.` };
    } else if (res.status >= 400) {
      entry = { at: Date.now(), robots: ALLOW_ALL, error: "" };
    } else {
      entry = { at: Date.now(), robots: parseRobots(res.body), error: "" };
    }
    cache.set(origin, entry);
  }
  if (entry.robots === "unavailable") return { allowed: false, reason: entry.unsafe ? "unsafe_target" : "robots_unavailable", error: entry.error };
  return isAllowed(entry.robots, url)
    ? { allowed: true, crawlDelaySec: entry.robots.crawlDelaySec }
    : { allowed: false, reason: "robots_disallowed", error: "The site's robots.txt asks bots not to read this page." };
}
