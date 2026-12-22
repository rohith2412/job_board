import type { CompanyStatus, FetchOutcome } from "@/models/MonitoredCompany";
import type { FetchResult } from "./fetcher";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

// How each kind of failure is retried: the first wait, how fast it grows, the longest wait, and after how many
// failures in a row the company is marked failed and left for an admin (it's no longer checked on its own).
type Rule = { firstWaitMs: number; maxWaitMs: number; failAfter: number };
const RULES: Record<Exclude<FetchOutcome, "ok" | "not_modified">, Rule> = {
  // Passing trouble: try again soon, backing off.
  timeout: { firstWaitMs: 30 * MIN, maxWaitMs: DAY, failAfter: 5 },
  network_error: { firstWaitMs: 30 * MIN, maxWaitMs: DAY, failAfter: 5 },
  server_error: { firstWaitMs: 30 * MIN, maxWaitMs: DAY, failAfter: 5 },
  robots_unavailable: { firstWaitMs: 30 * MIN, maxWaitMs: DAY, failAfter: 5 },
  too_many_redirects: { firstWaitMs: 6 * HOUR, maxWaitMs: DAY, failAfter: 3 },
  // The site asked us to slow down: wait at least as long as it said.
  rate_limited: { firstWaitMs: HOUR, maxWaitMs: DAY, failAfter: 5 },
  // Refused or behind a bot check: stop pushing. One more try a day later, then an admin looks.
  blocked: { firstWaitMs: DAY, maxWaitMs: 7 * DAY, failAfter: 2 },
  // The address is probably wrong now; an admin needs to fix it.
  not_found: { firstWaitMs: DAY, maxWaitMs: DAY, failAfter: 3 },
  client_error: { firstWaitMs: DAY, maxWaitMs: DAY, failAfter: 3 },
  not_html: { firstWaitMs: DAY, maxWaitMs: DAY, failAfter: 2 },
  too_large: { firstWaitMs: DAY, maxWaitMs: DAY, failAfter: 2 },
  // The feed came back in an unexpected shape: maybe a passing glitch, maybe the board changed.
  parse_error: { firstWaitMs: DAY, maxWaitMs: DAY, failAfter: 3 },
  // No way to read jobs from the page: look again in a week in case it changes, then leave it for an admin.
  unsupported: { firstWaitMs: 7 * DAY, maxWaitMs: 7 * DAY, failAfter: 2 },
  // Retrying won't change these.
  robots_disallowed: { firstWaitMs: 7 * DAY, maxWaitMs: 7 * DAY, failAfter: 1 },
  unsafe_target: { firstWaitMs: 7 * DAY, maxWaitMs: 7 * DAY, failAfter: 1 },
};

export function isSuccess(outcome: FetchOutcome) {
  return outcome === "ok" || outcome === "not_modified";
}

export type CompanyCheckState = { status: CompanyStatus; consecutiveFailures: number; frequencyHours: number; careerPageType?: string };

// Workable counts requests per computer, not per company: its "slow down" says nothing about the company asked, so
// it never marks one failed.

// What a company's record becomes after a check. A paused company stays paused whatever happened.
export type CheckOutcome = Pick<FetchResult, "outcome" | "statusCode" | "error" | "retryAfterMs" | "crawlDelaySec" | "etag" | "lastModified" | "contentHash">;

export function afterCheck(company: CompanyCheckState, result: CheckOutcome, now = new Date()) {
  const at = now.getTime();
  const common = { lastCheckedAt: now, lastOutcome: result.outcome, lastStatusCode: result.statusCode, lastError: result.error };
  if (isSuccess(result.outcome)) {
    return {
      ...common,
      lastSuccessfulCheckAt: now,
      consecutiveFailures: 0,
      status: company.status === "paused" ? "paused" : ("active" as CompanyStatus),
      nextCheckAt: new Date(at + company.frequencyHours * HOUR),
      ...(result.outcome === "ok" ? { etag: result.etag, lastModified: result.lastModified, contentHash: result.contentHash } : {}),
    };
  }
  const rule = RULES[result.outcome as keyof typeof RULES];
  const failures = company.consecutiveFailures + 1;
  const backoff = Math.min(rule.firstWaitMs * 2 ** (failures - 1), rule.maxWaitMs);
  const wait = Math.max(backoff, result.retryAfterMs ?? 0, (result.crawlDelaySec ?? 0) * 1000);
  const ourPace = result.outcome === "rate_limited" && company.careerPageType === "workable";
  const failed = failures >= rule.failAfter && !ourPace;
  return {
    ...common,
    consecutiveFailures: failures,
    status: company.status === "paused" ? "paused" : failed ? ("failed" as CompanyStatus) : ("active" as CompanyStatus),
    nextCheckAt: new Date(at + wait),
  };
}
