import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPublicHostname } from "./urls";

// Requests to company websites: only public addresses (each redirect and each DNS answer is checked, so a page
// can't send the checker to this machine or a private network), a time limit, a size limit, and a name that tells
// site owners who is asking.

export const USER_AGENT = "RebletJobsBot/1.0 (+https://www.reblet.com)";
export const BOT_TOKEN = "rebletjobsbot";

export type Deps = {
  fetch: typeof fetch;
  // Every address a host name resolves to.
  lookup: (host: string) => Promise<string[]>;
  sleep: (ms: number) => Promise<void>;
  // The least time between two requests to one host; tests set 0.
  minIntervalMs?: number;
};

export const defaultDeps: Deps = {
  fetch: (...args) => fetch(...args),
  lookup: async (host) => (await dnsLookup(host, { all: true, verbatim: true })).map((a) => a.address),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

// Private, loopback, link-local (including cloud metadata at 169.254.169.254), carrier-grade NAT and reserved ranges.
export function isPrivateAddress(ip: string): boolean {
  const v4 = ip.match(/^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.(\d+)$/i);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const v6 = ip.toLowerCase();
  if (isIP(v6) !== 6) return true; // not an address at all: don't trust it
  return v6 === "::" || v6 === "::1" || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith("ff") || v6.startsWith("64:ff9b:") || v6.startsWith("2001:db8:");
}

export type HttpResult =
  | {
      ok: true;
      status: number;
      headers: Headers;
      body: string;
      bytes: number;
      finalUrl: string;
      redirects: string[];
    }
  | {
      ok: false;
      reason: "unsafe_target" | "too_many_redirects" | "timeout" | "network_error" | "too_large";
      error: string;
      finalUrl: string;
      redirects: string[];
    };

export type RequestOptions = {
  method?: "GET" | "POST";
  body?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
};

async function checkTarget(url: URL, deps: Deps): Promise<string | null> {
  if (url.protocol !== "https:" && url.protocol !== "http:") return `Won't follow a ${url.protocol} address.`;
  if (url.username || url.password) return "Won't send credentials in an address.";
  if (!isPublicHostname(url.hostname)) return `${url.hostname} isn't a public host.`;
  let addresses: string[];
  try {
    addresses = await deps.lookup(url.hostname);
  } catch {
    return null; // let the request itself report the DNS failure as a network error
  }
  const bad = addresses.find(isPrivateAddress);
  return bad ? `${url.hostname} points at a private address (${bad}).` : null;
}

function charsetOf(contentType: string) {
  const m = contentType.match(/charset="?([\w-]+)"?/i);
  return m ? m[1].toLowerCase() : "utf-8";
}

// Reads at most maxBytes of the body; null when it's longer. Gives up when the signal says so: Node normally ends the
// body itself then, but a bug can leave it open (crash-guard.ts), and the read would wait for ever.
async function readCapped(res: Response, maxBytes: number, signal: AbortSignal): Promise<Uint8Array | null> {
  const declared = Number(res.headers.get("content-length"));
  if (declared > maxBytes) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.body) return new Uint8Array();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  let giveUp = () => {};
  const timeUp = new Promise<never>((_, reject) => {
    giveUp = () => reject(signal.reason);
    if (signal.aborted) giveUp();
    else signal.addEventListener("abort", giveUp, { once: true });
  });
  timeUp.catch(() => {});
  try {
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), timeUp]);
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    signal.removeEventListener("abort", giveUp);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

// A GET (or POST) that follows up to maxRedirects redirects itself, checking every hop.
export async function safeGet(address: string, opts: RequestOptions = {}, deps: Deps = defaultDeps): Promise<HttpResult> {
  const { timeoutMs = 15_000, maxBytes = 5_000_000, maxRedirects = 5 } = opts;
  const signal = AbortSignal.timeout(timeoutMs);
  const redirects: string[] = [];
  let method = opts.method ?? "GET";
  let reqBody = opts.body;
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return { ok: false, reason: "unsafe_target", error: "Not a web address.", finalUrl: address, redirects };
  }
  for (let hop = 0; ; hop++) {
    const unsafe = await checkTarget(url, deps);
    if (unsafe) return { ok: false, reason: "unsafe_target", error: unsafe, finalUrl: url.toString(), redirects };
    let res: Response;
    try {
      res = await deps.fetch(url, {
        method,
        body: reqBody,
        redirect: "manual",
        signal,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.5",
          "Accept-Language": "en-US,en;q=0.8",
          ...opts.headers,
        },
      });
    } catch (err) {
      const timedOut = signal.aborted || (err as Error)?.name === "TimeoutError" || (err as Error)?.name === "AbortError";
      return {
        ok: false,
        reason: timedOut ? "timeout" : "network_error",
        error: timedOut ? `No answer within ${Math.round(timeoutMs / 1000)} s.` : String((err as Error)?.cause ?? (err as Error)?.message ?? err).slice(0, 300),
        finalUrl: url.toString(),
        redirects,
      };
    }
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel().catch(() => {});
      if (hop >= maxRedirects) return { ok: false, reason: "too_many_redirects", error: `More than ${maxRedirects} redirects.`, finalUrl: url.toString(), redirects };
      try {
        url = new URL(location, url);
      } catch {
        return { ok: false, reason: "network_error", error: "Redirected to an address that doesn't parse.", finalUrl: url.toString(), redirects };
      }
      redirects.push(url.toString());
      // Only 307 and 308 repeat a POST; other redirects turn it into a plain GET.
      if (res.status !== 307 && res.status !== 308) {
        method = "GET";
        reqBody = undefined;
      }
      continue;
    }
    let raw: Uint8Array | null;
    try {
      raw = await readCapped(res, maxBytes, signal);
    } catch (err) {
      const timedOut = signal.aborted;
      return { ok: false, reason: timedOut ? "timeout" : "network_error", error: timedOut ? `No answer within ${Math.round(timeoutMs / 1000)} s.` : String((err as Error)?.message ?? err).slice(0, 300), finalUrl: url.toString(), redirects };
    }
    if (!raw) return { ok: false, reason: "too_large", error: `Larger than ${Math.round(maxBytes / 1_000_000)} MB.`, finalUrl: url.toString(), redirects };
    let body: string;
    try {
      body = new TextDecoder(charsetOf(res.headers.get("content-type") ?? "")).decode(raw);
    } catch {
      body = new TextDecoder("utf-8").decode(raw);
    }
    return { ok: true, status: res.status, headers: res.headers, body, bytes: raw.byteLength, finalUrl: url.toString(), redirects };
  }
}
