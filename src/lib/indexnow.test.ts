import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDEXNOW_KEY, jobPageUrls, tellIndexNow } from "./indexnow";

const NOW = Date.parse("2026-12-22T12:00:00Z");
const A = "https://www.reblet.com/jobs/a", B = "https://www.reblet.com/jobs/b";
// Stands in for the site's key file and Bing: nothing here reaches either.
function web({ file = 200, bing = 200, retryAfter = null as string | null } = {}) {
  const sent: { url: string; body: { host: string; key: string; urlList: string[] } }[] = [];
  const answer = (status: number, text = "") => ({ ok: status >= 200 && status < 300, status, text: async () => text, headers: { get: () => retryAfter } });
  return {
    sent,
    fetcher: async (url: string, init?: { body?: string }) => {
      if (url.endsWith(".txt")) return answer(file, `${INDEXNOW_KEY}\n`);
      sent.push({ url, body: JSON.parse(init!.body!) });
      return answer(bing);
    },
  };
}

describe("IndexNow", () => {
  it("has its key file where Bing looks for it", () => {
    expect(INDEXNOW_KEY).toMatch(/^[a-f0-9]{32}$/);
    expect(readFileSync(`public/${INDEXNOW_KEY}.txt`, "utf8")).toBe(INDEXNOW_KEY);
  });

  it("picks the job pages out of what a run refreshed", () => {
    expect(jobPageUrls(["/", "/jobs", "/jobs/a", "/jobs/in", "/jobs/remote", "/jobs/roles/sales", "/companies/x", "/jobs/b"])).toEqual([A, B]);
  });

  it("sends each page once, with what was waiting", async () => {
    const w = web();
    const r = await tellIndexNow({ waiting: [B, A] }, [A], { fetcher: w.fetcher, now: NOW });
    expect(r).toEqual({ state: { waiting: [] }, sent: 2, note: null, problem: null });
    expect(w.sent).toEqual([{ url: "https://www.bing.com/indexnow", body: { host: "www.reblet.com", key: INDEXNOW_KEY, urlList: [A, B] } }]);
  });

  it("sends nothing when nothing changed, or before the key file is live", async () => {
    const w = web({ file: 404 });
    expect((await tellIndexNow(undefined, [], w)).sent).toBe(0);
    expect(await tellIndexNow(undefined, [A], w)).toMatchObject({ sent: 0, state: { waiting: [] }, problem: null });
    expect(w.sent).toHaveLength(0);
  });

  it("waits as long as Bing asks, then sends", async () => {
    const r = await tellIndexNow(undefined, [A], { fetcher: web({ bing: 429, retryAfter: "7200" }).fetcher, now: NOW });
    expect(r.state).toEqual({ waiting: [A], notBefore: NOW + 7_200_000 });
    const w = web();
    const early = await tellIndexNow(r.state, [B], { fetcher: w.fetcher, now: NOW + 3_600_000 });
    expect(early.state).toEqual({ waiting: [B, A], notBefore: NOW + 7_200_000 });
    expect(w.sent).toHaveLength(0);
    expect((await tellIndexNow(early.state, [], { fetcher: w.fetcher, now: NOW + 7_200_001 })).sent).toBe(2);
  });

  it("keeps the pages when Bing or the site is down, and drops them when Bing calls the request wrong", async () => {
    expect(await tellIndexNow(undefined, [A], { ...web({ bing: 503 }), now: NOW })).toMatchObject({ state: { waiting: [A] }, problem: "answered 503" });
    expect((await tellIndexNow(undefined, [A], { ...web({ file: 500 }), now: NOW })).state.waiting).toEqual([A]);
    const offline = async () => { throw new Error("offline"); };
    expect(await tellIndexNow(undefined, [A], { fetcher: offline, now: NOW })).toMatchObject({ state: { waiting: [A] }, problem: "offline" });
    expect(await tellIndexNow(undefined, [A], { ...web({ bing: 422 }), now: NOW })).toMatchObject({ state: { waiting: [] }, problem: "refused the notices (422)" });
  });
});
