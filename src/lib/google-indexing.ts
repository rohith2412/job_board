// Tells Google the moment a job goes up or comes down, through Google's Indexing API, so new jobs can show in
// Google's job search within hours instead of waiting for Google to find them in the sitemap. Google allows this API
// only for pages with job posting data, which every Reblet job page has. It's free; Google's default limit is 200
// notices a day per project (more can be asked for in Google Cloud), counted from midnight Pacific time.
//
// The Mac's hourly run (scripts/local-jobs.mjs) calls this with the job pages it changed: a job that's live is sent as
// URL_UPDATED, a closed one (its page now answers 404) as URL_DELETED. What doesn't fit in today's limit waits for the
// next run, newest first, and the oldest waiting are dropped once there are too many: the sitemap still has them.
//
// Setup: a Google Cloud service account with the Indexing API turned on, added as an owner of reblet.com in Search
// Console, and its JSON key saved on the Mac. GOOGLE_INDEXING_KEY_FILE in .env.local is the key file's path.
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";

export type Notice = { url: string; type: "URL_UPDATED" | "URL_DELETED" };
export type IndexingState = { queue: Notice[]; day: string; sentToday: number };
type Key = { client_email: string; private_key: string; token_uri?: string };
type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

const SCOPE = "https://www.googleapis.com/auth/indexing";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const PUBLISH_URL = "https://indexing.googleapis.com/v3/urlNotifications:publish";
export const PER_DAY = 200;
// Waiting notices kept at most; past this the oldest go (the sitemap still lists them).
const MAX_WAITING = 5_000;

// The service account key, or null when none is set up (then nothing is sent).
export function indexingKey(env: Record<string, string | undefined> = process.env): Key | null {
  const file = env.GOOGLE_INDEXING_KEY_FILE?.trim();
  if (!file) return null;
  const key = JSON.parse(readFileSync(file.replace(/^~(?=\/)/, env.HOME ?? "~"), "utf8")) as Key;
  if (!key.client_email || !key.private_key) throw new Error("the Google key file has no client_email or private_key");
  return key;
}

// Google's day, which the limit counts in: midnight to midnight Pacific time.
export const pacificDay = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now);

// Adds this run's notices to what's waiting. A page's latest news replaces older news about it; new ones go first.
export function enqueue(state: IndexingState | undefined, notices: Notice[], now: Date): IndexingState {
  const day = pacificDay(now);
  const s: IndexingState = state && state.day === day ? { ...state } : { queue: state?.queue ?? [], day, sentToday: 0 };
  const fresh = new Set(notices.map((n) => n.url));
  s.queue = [...notices, ...s.queue.filter((n) => !fresh.has(n.url))].slice(0, MAX_WAITING);
  return s;
}

const base64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

// An access token for the service account: a request signed with its private key, swapped at Google for a token.
export async function accessToken(key: Key, fetcher: Fetcher = fetch as unknown as Fetcher, now = new Date()): Promise<string> {
  const iat = Math.floor(now.getTime() / 1000);
  const aud = key.token_uri || TOKEN_URL;
  const unsigned = `${base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))}.${base64url(JSON.stringify({ iss: key.client_email, scope: SCOPE, aud, iat, exp: iat + 3600 }))}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(key.private_key);
  const res = await fetcher(aud, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${base64url(signature)}` }).toString(),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !body.access_token) throw new Error(`Google refused the key (${res.status} ${body.error_description ?? body.error ?? ""})`.trim());
  return body.access_token;
}

export type SendResult = { state: IndexingState; sent: number; failed: number; stoppedBy: string | null };

// Sends what today's limit allows, oldest-waiting last. Stops at Google's "too many" (the limit is spent) or at a
// refusal that would repeat for every notice (a key Google doesn't accept for reblet.com).
export async function sendWaiting(state: IndexingState, key: Key, opts: { perDay?: number; fetcher?: Fetcher; now?: Date } = {}): Promise<SendResult> {
  const fetcher = opts.fetcher ?? (fetch as unknown as Fetcher);
  const now = opts.now ?? new Date();
  const s = enqueue(state, [], now);
  const room = Math.max(0, (opts.perDay ?? PER_DAY) - s.sentToday);
  if (!room || !s.queue.length) return { state: s, sent: 0, failed: 0, stoppedBy: null };
  const token = await accessToken(key, fetcher, now);
  let sent = 0;
  let failed = 0;
  let stoppedBy: string | null = null;
  const done = new Set<string>();
  for (const notice of s.queue.slice(0, room)) {
    const res = await fetcher(PUBLISH_URL, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify(notice),
    });
    if (res.ok) {
      sent++;
      done.add(notice.url);
      continue;
    }
    if (res.status === 429) {
      stoppedBy = "Google's daily limit is spent";
      s.sentToday = opts.perDay ?? PER_DAY;
      break;
    }
    if (res.status === 401 || res.status === 403) {
      stoppedBy = `Google refused the notices (${res.status}): is the service account an owner of reblet.com in Search Console?`;
      break;
    }
    // Anything else is about this one page: drop it rather than retry it forever.
    failed++;
    done.add(notice.url);
  }
  s.sentToday += sent;
  s.queue = s.queue.filter((n) => !done.has(n.url));
  return { state: s, sent, failed, stoppedBy };
}
