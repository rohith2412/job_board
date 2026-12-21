import { beforeEach, describe, expect, it } from "vitest";
import { classifyStatus, fetchCareerPage, looksLikeBotChallenge, parseRetryAfter } from "../fetcher";
import { clearRobotsCache } from "../robots";
import { fakeDeps, html } from "./fakes";

const PAGE = "https://acme.io/careers";
beforeEach(clearRobotsCache);

describe("fetchCareerPage", () => {
  it("fetches a page, fingerprints it and remembers its validators", async () => {
    const { deps } = fakeDeps({ [PAGE]: () => html("<h1>Open roles</h1>", { headers: { etag: '"v1"', "last-modified": "Wed, 01 Dec 2026 10:00:00 GMT" } }) });
    const r = await fetchCareerPage(PAGE, {}, {}, deps);
    expect(r.outcome).toBe("ok");
    expect(r.etag).toBe('"v1"');
    expect(r.lastModified).toBe("Wed, 01 Dec 2026 10:00:00 GMT");
    expect(r.contentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(r.changed).toBe(true);
    expect(r.body).toContain("Open roles");

    const again = await fetchCareerPage(PAGE, { contentHash: r.contentHash }, { conditional: false }, deps);
    expect(again.changed).toBe(false);
  });

  it("asks only for changes, and an unchanged page comes back as not modified", async () => {
    const { deps, calls } = fakeDeps({ [PAGE]: ({ headers }) => (headers["if-none-match"] === '"v1"' ? new Response(null, { status: 304 }) : html("new")) });
    const r = await fetchCareerPage(PAGE, { etag: '"v1"', contentHash: "abc" }, {}, deps);
    expect(r.outcome).toBe("not_modified");
    expect(r.contentHash).toBe("abc");
    expect(calls.find((c) => c.url === PAGE)?.headers["if-none-match"]).toBe('"v1"');
  });

  it("doesn't fetch a page robots.txt rules out", async () => {
    const { deps, calls } = fakeDeps({ "https://acme.io/robots.txt": () => new Response("User-agent: *\nDisallow: /careers"), [PAGE]: () => html("x") });
    const r = await fetchCareerPage(PAGE, {}, {}, deps);
    expect(r.outcome).toBe("robots_disallowed");
    expect(calls.some((c) => c.url === PAGE)).toBe(false);
  });

  it("retries passing errors twice with a growing wait, then gives up", async () => {
    const { deps, calls, sleeps } = fakeDeps({ [PAGE]: () => new Response("down", { status: 502 }) });
    const r = await fetchCareerPage(PAGE, {}, {}, deps);
    expect(r.outcome).toBe("server_error");
    expect(r.attempts).toBe(3);
    expect(sleeps).toEqual([1000, 3000]);
    expect(calls.filter((c) => c.url === PAGE)).toHaveLength(3);
  });

  it("recovers when a retry succeeds", async () => {
    let n = 0;
    const { deps } = fakeDeps({ [PAGE]: () => (++n === 1 ? new Response("down", { status: 500 }) : html("ok")) });
    const r = await fetchCareerPage(PAGE, {}, {}, deps);
    expect(r.outcome).toBe("ok");
    expect(r.attempts).toBe(2);
  });

  it("doesn't retry a refusal or a rate limit, and reports how long to wait", async () => {
    const blocked = fakeDeps({ [PAGE]: () => html("no", { status: 403 }) });
    const b = await fetchCareerPage(PAGE, {}, {}, blocked.deps);
    expect(b.outcome).toBe("blocked");
    expect(b.attempts).toBe(1);

    clearRobotsCache();
    const limited = fakeDeps({ [PAGE]: () => html("slow down", { status: 429, headers: { "retry-after": "120" } }) });
    const l = await fetchCareerPage(PAGE, {}, {}, limited.deps);
    expect(l.outcome).toBe("rate_limited");
    expect(l.retryAfterMs).toBe(120_000);
    expect(l.attempts).toBe(1);
  });

  it("recognizes a bot check even when it answers 200", async () => {
    const { deps } = fakeDeps({ [PAGE]: () => html("<html><head><title>Just a moment...</title></head><body>cf-chl-bypass</body></html>") });
    const r = await fetchCareerPage(PAGE, {}, {}, deps);
    expect(r.outcome).toBe("blocked");
    expect(r.error).toMatch(/bot check/);
  });

  it("doesn't take a list or a feed that names a bot-check company for a bot check", async () => {
    for (const [type, body] of [["text/csv", 'ats_vendor,company_name\ngreenhouse,"DataDome"\n'], ["application/json", '{"jobs":[{"title":"Engineer at DataDome"}]}']]) {
      clearRobotsCache();
      const { deps } = fakeDeps({ [PAGE]: () => new Response(body, { headers: { "content-type": type } }) });
      expect((await fetchCareerPage(PAGE, {}, {}, deps)).outcome).toBe("ok");
    }
  });

  it("refuses something that isn't a web page", async () => {
    const { deps } = fakeDeps({ [PAGE]: () => new Response("%PDF", { headers: { "content-type": "application/pdf" } }) });
    expect((await fetchCareerPage(PAGE, {}, {}, deps)).outcome).toBe("not_html");
  });
});

describe("helpers", () => {
  it("classifies status codes", () => {
    expect(classifyStatus(200, null)).toBe("ok");
    expect(classifyStatus(304, null)).toBe("not_modified");
    expect(classifyStatus(403, null)).toBe("blocked");
    expect(classifyStatus(410, null)).toBe("not_found");
    expect(classifyStatus(429, null)).toBe("rate_limited");
    expect(classifyStatus(503, "60")).toBe("rate_limited");
    expect(classifyStatus(503, null)).toBe("server_error");
    expect(classifyStatus(400, null)).toBe("client_error");
  });

  it("reads Retry-After as seconds or a date", () => {
    const now = Date.parse("2026-12-13T10:00:00Z");
    expect(parseRetryAfter("30", now)).toBe(30_000);
    expect(parseRetryAfter("Sun, 13 Dec 2026 10:05:00 GMT", now)).toBe(300_000);
    expect(parseRetryAfter("garbage", now)).toBeUndefined();
    expect(parseRetryAfter("999999", now)).toBe(86_400_000);
  });

  it("doesn't mistake Cloudflare's background script on a normal page for a bot check", () => {
    const page = `<title>Hugging Face - Current Openings</title><script>var u='/cdn-cgi/challenge-platform/scripts/jsd/main.js?ray=a698d9ce8f1b051b'</script>`;
    expect(looksLikeBotChallenge(page)).toBe(false);
    expect(looksLikeBotChallenge(`<script>window._cf_chl_opt={cvId:'3'}</script>`)).toBe(true);
  });

  it("doesn't mistake an application form's reCAPTCHA for a bot check", () => {
    expect(looksLikeBotChallenge('<form><script src="https://www.google.com/recaptcha/api.js"></script><h1>Apply</h1></form>')).toBe(false);
  });
});
