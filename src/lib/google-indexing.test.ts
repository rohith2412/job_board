import { createVerify, generateKeyPairSync } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { accessToken, enqueue, indexingKey, pacificDay, sendWaiting, type Notice } from "./google-indexing";

// A made-up service account: nothing here reaches Google.
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KEY = { client_email: "bot@example.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }).toString() };
const NOW = new Date("2026-12-21T18:00:00Z");
const job = (slug: string, type: Notice["type"] = "URL_UPDATED"): Notice => ({ url: `https://www.reblet.com/jobs/${slug}`, type });

type Call = { url: string; body: string; auth?: string };
function google(answer: (n: number) => number = () => 200) {
  const calls: Call[] = [];
  let published = 0;
  const fetcher = async (url: string, init: { headers: Record<string, string>; body: string }) => {
    calls.push({ url, body: init.body, auth: init.headers.authorization });
    if (url.includes("oauth2")) return { ok: true, status: 200, json: async () => ({ access_token: "token-1" }) };
    const status = answer(++published);
    return { ok: status === 200, status, json: async () => ({}) };
  };
  return { calls, fetcher };
}

describe("accessToken", () => {
  it("signs a request with the service account's key and swaps it for a token", async () => {
    const g = google();
    expect(await accessToken(KEY, g.fetcher, NOW)).toBe("token-1");
    const assertion = new URLSearchParams(g.calls[0].body).get("assertion")!;
    const [head, claims, signature] = assertion.split(".");
    expect(createVerify("RSA-SHA256").update(`${head}.${claims}`).verify(publicKey, Buffer.from(signature, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toMatchObject({
      iss: KEY.client_email,
      scope: "https://www.googleapis.com/auth/indexing",
      aud: "https://oauth2.googleapis.com/token",
      exp: NOW.getTime() / 1000 + 3600,
    });
  });
});

describe("enqueue", () => {
  it("puts new notices first and keeps one per page, the latest", () => {
    const s = enqueue({ queue: [job("a"), job("b")], day: pacificDay(NOW), sentToday: 50 }, [job("c"), job("a", "URL_DELETED")], NOW);
    expect(s.queue).toEqual([job("c"), job("a", "URL_DELETED"), job("b")]);
    expect(s.sentToday).toBe(50);
  });
  it("starts a new count at midnight Pacific time", () => {
    const s = enqueue({ queue: [job("a")], day: "2026-12-20", sentToday: 200 }, [], NOW);
    expect(s).toEqual({ queue: [job("a")], day: "2026-12-21", sentToday: 0 });
  });
});

describe("sendWaiting", () => {
  it("sends up to the day's limit and keeps the rest for later", async () => {
    const g = google();
    const r = await sendWaiting(enqueue(undefined, [job("a"), job("b"), job("c", "URL_DELETED")], NOW), KEY, { perDay: 2, fetcher: g.fetcher, now: NOW });
    expect(r).toMatchObject({ sent: 2, failed: 0, stoppedBy: null, state: { sentToday: 2, queue: [job("c", "URL_DELETED")] } });
    const published = g.calls.filter((c) => c.url.includes("urlNotifications:publish"));
    expect(published.map((c) => JSON.parse(c.body))).toEqual([job("a"), job("b")]);
    expect(published[0].auth).toBe("Bearer token-1");
    // Nothing more today, and no token asked for.
    const again = await sendWaiting(r.state, KEY, { perDay: 2, fetcher: g.fetcher, now: NOW });
    expect(again.sent).toBe(0);
    expect(g.calls.length).toBe(3);
  });

  it("stops at Google's 'too many' and at a key Google won't take, keeping what wasn't sent", async () => {
    const full = await sendWaiting(enqueue(undefined, [job("a"), job("b"), job("c")], NOW), KEY, { fetcher: google((n) => (n === 2 ? 429 : 200)).fetcher, now: NOW });
    expect(full).toMatchObject({ sent: 1, stoppedBy: "Google's daily limit is spent" });
    expect(full.state.queue).toEqual([job("b"), job("c")]);
    expect(full.state.sentToday).toBeGreaterThanOrEqual(200);

    const refused = await sendWaiting(enqueue(undefined, [job("a"), job("b")], NOW), KEY, { fetcher: google(() => 403).fetcher, now: NOW });
    expect(refused.sent).toBe(0);
    expect(refused.stoppedBy).toMatch(/owner of reblet\.com/);
    expect(refused.state.queue).toHaveLength(2);
  });

  it("drops a single page Google rejects instead of retrying it forever", async () => {
    const r = await sendWaiting(enqueue(undefined, [job("a"), job("b")], NOW), KEY, { fetcher: google((n) => (n === 1 ? 400 : 200)).fetcher, now: NOW });
    expect(r).toMatchObject({ sent: 1, failed: 1, state: { queue: [] } });
  });
});

describe("indexingKey", () => {
  it("reads the key file named in the environment, and is off without one", () => {
    expect(indexingKey({})).toBeNull();
    const file = join(mkdtempSync(join(tmpdir(), "idx-")), "key.json");
    writeFileSync(file, JSON.stringify(KEY));
    expect(indexingKey({ GOOGLE_INDEXING_KEY_FILE: file })).toMatchObject({ client_email: KEY.client_email });
  });
});
