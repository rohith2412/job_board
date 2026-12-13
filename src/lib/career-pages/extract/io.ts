import type { FetchOutcome } from "@/models/MonitoredCompany";
import { politeFetch, type FetchResult, type PoliteOptions } from "../fetcher";
import { defaultDeps, type Deps } from "../http";

// A request that didn't produce something readable; carries the fetch result so the check can log why.
export class ReadFailure extends Error {
  constructor(
    public outcome: FetchOutcome,
    message: string,
    public result?: FetchResult
  ) {
    super(message);
  }
}

// What readers use to ask a job board for data: polite requests, counted, failing loudly.
export type Io = {
  text(url: string, opts?: PoliteOptions): Promise<string>;
  json<T = unknown>(url: string, opts?: PoliteOptions): Promise<T>;
  stats: { requests: number; bytes: number; ms: number; last?: FetchResult };
};

// Job boards' public feeds are made to be read by programs, so their requests are spaced less than a company site's.
const API_INTERVAL_MS = 250;

export function makeIo(deps: Deps = defaultDeps): Io {
  const stats: Io["stats"] = { requests: 0, bytes: 0, ms: 0 };
  async function text(url: string, opts: PoliteOptions = {}) {
    const res = await politeFetch(url, { minIntervalMs: deps.minIntervalMs ?? API_INTERVAL_MS, maxBytes: 20_000_000, conditional: false, ...opts }, deps);
    stats.requests += res.attempts || 1;
    stats.bytes += res.bytes;
    stats.ms += res.durationMs;
    stats.last = res;
    if (res.outcome !== "ok" || res.body == null) throw new ReadFailure(res.outcome, res.error || `Answered ${res.statusCode ?? res.outcome}.`, res);
    return res.body;
  }
  return {
    stats,
    text,
    async json<T>(url: string, opts: PoliteOptions = {}) {
      const body = await text(url, { ...opts, headers: { Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}), ...opts.headers } });
      try {
        return JSON.parse(body) as T;
      } catch {
        throw new ReadFailure("parse_error", `${new URL(url).host} didn't return the job list it usually does.`);
      }
    },
  };
}
