import { createHash } from "node:crypto";
import type { FetchOutcome } from "@/models/MonitoredCompany";
import { defaultDeps, safeGet, type Deps } from "./http";
import { robotsVerdict } from "./robots";

export type FetchState = { etag?: string; lastModified?: string; contentHash?: string };

export type FetchResult = {
  outcome: FetchOutcome;
  statusCode?: number;
  finalUrl: string;
  redirects: string[];
  durationMs: number;
  bytes: number;
  attempts: number;
  error: string;
  contentType: string;
  // What to send next time, and the content's fingerprint.
  etag: string;
  lastModified: string;
  contentHash: string;
  // True when the content differs from the last check (or there was no last check).
  changed: boolean;
  // How long the site asked us to wait (429 or 503 with Retry-After), and its robots.txt crawl delay.
  retryAfterMs?: number;
  crawlDelaySec?: number | null;
  // The page itself, for reading jobs from it. Never stored.
  body?: string;
};

// Responses worth reading: web pages, JSON and XML feeds, plain text.
const READABLE = /^(text\/html|application\/xhtml\+xml|application\/(ld\+)?json|application\/[\w.+-]*\+json|text\/json|application\/xml|text\/xml|application\/rss\+xml|application\/atom\+xml|text\/plain|text\/csv)\b/i;

// Bot checks from common protection services. These pages aren't career pages, and getting past them isn't ours to do.
const CHALLENGE = [
  /<title>\s*(just a moment|attention required!? \| cloudflare|access denied|security check)/i,
  /class="title">\s*Security Check</i, // Workday's bot check
  // Cloudflare's challenge page. (Its background script at /cdn-cgi/challenge-platform/scripts/ runs on ordinary pages too.)
  /_cf_chl_opt|cf-chl-|\/cdn-cgi\/challenge-platform\/h\//i,
  /_Incapsula_Resource|incapsula incident id/i,
  /px-captcha|perimeterx/i,
  /geo\.captcha-delivery\.com|datadome/i,
  /Reference&#32;&#35;\d+\.[0-9a-f]+/i, // Akamai "Access Denied" reference number
];

export function looksLikeBotChallenge(body: string) {
  return CHALLENGE.some((re) => re.test(body.slice(0, 200_000)));
}

// Retry-After as seconds or a date, in milliseconds from now (capped at a day).
export function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const secs = Number(value.trim());
  const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) && ms > 0 ? Math.min(ms, 86_400_000) : undefined;
}

// Errors worth trying again within the same check, after a short wait.
const TRANSIENT: FetchOutcome[] = ["timeout", "network_error", "server_error"];
const RETRY_WAITS_MS = [1_000, 3_000];

export function classifyStatus(status: number, retryAfter: string | null): FetchOutcome {
  if (status === 304) return "not_modified";
  if (status >= 200 && status < 300) return "ok";
  if (status === 401 || status === 403 || status === 407 || status === 451) return "blocked";
  if (status === 404 || status === 410) return "not_found";
  if (status === 429) return "rate_limited";
  if (status === 503 && retryAfter) return "rate_limited";
  if (status >= 500) return "server_error";
  return "client_error";
}

const MESSAGE: Partial<Record<FetchOutcome, (status?: number) => string>> = {
  blocked: (s) => `The site refused the request${s ? ` (${s})` : ""}. Not retrying until it's checked again later.`,
  not_found: (s) => `The page is gone${s ? ` (${s})` : ""}. The career page address may have changed.`,
  rate_limited: (s) => `The site asked us to slow down${s ? ` (${s})` : ""}.`,
  server_error: (s) => `The site had an error${s ? ` (${s})` : ""}.`,
  client_error: (s) => `The site didn't accept the request${s ? ` (${s})` : ""}.`,
};

export type PoliteOptions = {
  method?: "GET" | "POST";
  body?: string;
  headers?: Record<string, string>;
  // Validators and fingerprint from last time; validators are sent only when conditional isn't false.
  state?: FetchState;
  conditional?: boolean;
  maxBytes?: number;
  // The least time between requests to this host (robots.txt's Crawl-delay can make it longer).
  minIntervalMs?: number;
};

// When each host may next be asked something: requests to one site are spaced out even when many checks run at once.
const nextSlot = new Map<string, number>();
const DEFAULT_INTERVAL_MS = 1_000;

// Hosts that share one rate limiter are spaced as one site: every company's Workday board sits behind the same
// protection, which shows a bot check when it sees a burst across companies, and Workable answers "slow down" after a
// few hundred quick requests, whichever companies they were for.
const SHARED_HOSTS: { suffix: string; key: string; minIntervalMs: number }[] = [
  { suffix: ".myworkdayjobs.com", key: "myworkdayjobs.com", minIntervalMs: 2_000 },
  { suffix: "apply.workable.com", key: "apply.workable.com", minIntervalMs: 3_000 },
];
export function spacingFor(host: string) {
  const shared = SHARED_HOSTS.find((h) => host.endsWith(h.suffix));
  return shared ? { key: shared.key, minIntervalMs: shared.minIntervalMs } : { key: host, minIntervalMs: 0 };
}

async function waitForHost(host: string, intervalMs: number, deps: Deps) {
  const now = Date.now();
  const slot = Math.max(nextSlot.get(host) ?? 0, now);
  nextSlot.set(host, slot + intervalMs);
  if (slot > now) await deps.sleep(slot - now);
}

// Any request to a company's site or job board, made politely: robots.txt first, requests to one host spaced out,
// validators sent so an unchanged page isn't downloaded again, a couple of quick retries for passing errors, and a
// category for whatever went wrong.
export async function politeFetch(url: string, opts: PoliteOptions = {}, deps: Deps = defaultDeps): Promise<FetchResult> {
  const started = Date.now();
  const state = opts.state ?? {};
  const base = {
    finalUrl: url,
    redirects: [] as string[],
    bytes: 0,
    attempts: 0,
    error: "",
    contentType: "",
    etag: state.etag ?? "",
    lastModified: state.lastModified ?? "",
    contentHash: state.contentHash ?? "",
    changed: false,
  };
  const done = (r: Partial<FetchResult> & { outcome: FetchOutcome }): FetchResult => ({ ...base, ...r, durationMs: Date.now() - started });

  let robots: Awaited<ReturnType<typeof robotsVerdict>>;
  try {
    robots = await robotsVerdict(url, deps);
  } catch {
    return done({ outcome: "unsafe_target", error: "Not a web address." });
  }
  if (!robots.allowed) return done({ outcome: robots.reason, error: robots.error });
  const spacing = spacingFor(new URL(url).host);
  const host = spacing.key;
  const interval = Math.max((robots.crawlDelaySec ?? 0) * 1000, opts.minIntervalMs ?? deps.minIntervalMs ?? DEFAULT_INTERVAL_MS, deps.minIntervalMs === 0 ? 0 : spacing.minIntervalMs);

  const headers: Record<string, string> = { ...opts.headers };
  if (opts.conditional !== false) {
    if (state.etag) headers["If-None-Match"] = state.etag;
    if (state.lastModified) headers["If-Modified-Since"] = state.lastModified;
  }

  for (let attempt = 1; ; attempt++) {
    await waitForHost(host, interval, deps);
    const res = await safeGet(url, { method: opts.method, body: opts.body, headers, maxBytes: opts.maxBytes }, deps);
    const common = { attempts: attempt, crawlDelaySec: robots.crawlDelaySec, finalUrl: res.finalUrl, redirects: res.redirects };
    let result: FetchResult;
    if (!res.ok) {
      result = done({ ...common, outcome: res.reason, error: res.error });
    } else {
      const retryAfter = res.headers.get("retry-after");
      const outcome = classifyStatus(res.status, retryAfter);
      const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const fields = { ...common, statusCode: res.status, bytes: res.bytes, contentType };
      // Bot checks are web pages: a job feed or a list (JSON, CSV) that merely names one, like a company called DataDome, isn't one.
      const page = !contentType || /html/.test(contentType);
      if ((outcome === "ok" || outcome === "blocked" || outcome === "rate_limited" || res.status === 503) && page && looksLikeBotChallenge(res.body)) {
        result = done({
          ...fields,
          outcome: outcome === "rate_limited" ? "rate_limited" : "blocked",
          error: "The site showed a bot check (CAPTCHA or similar). Not getting past it; check this company by hand.",
          retryAfterMs: parseRetryAfter(retryAfter),
        });
      } else if (outcome === "ok" && contentType && !READABLE.test(contentType)) {
        result = done({ ...fields, outcome: "not_html", error: `The address returns ${contentType}, not a web page.` });
      } else if (outcome === "ok") {
        const contentHash = createHash("sha256").update(res.body).digest("hex");
        result = done({
          ...fields,
          outcome,
          etag: res.headers.get("etag") ?? "",
          lastModified: res.headers.get("last-modified") ?? "",
          contentHash,
          changed: contentHash !== state.contentHash,
          body: res.body,
        });
      } else if (outcome === "not_modified") {
        result = done({ ...fields, outcome });
      } else {
        result = done({ ...fields, outcome, error: MESSAGE[outcome]?.(res.status) ?? `Answered ${res.status}.`, retryAfterMs: parseRetryAfter(retryAfter) });
      }
    }
    if (!TRANSIENT.includes(result.outcome) || attempt > RETRY_WAITS_MS.length) return result;
    await deps.sleep(RETRY_WAITS_MS[attempt - 1]);
  }
}

// A company's career page itself.
export function fetchCareerPage(url: string, state: FetchState = {}, opts: { conditional?: boolean } = {}, deps: Deps = defaultDeps) {
  return politeFetch(url, { state, conditional: opts.conditional }, deps);
}

// Wipes the per-host spacing (tests).
export function resetHostSpacing() {
  nextSlot.clear();
}
