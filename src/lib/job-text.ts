// The full text of job descriptions, kept in Cloudflare D1 so it doesn't fill the main database. MongoDB holds
// everything the site searches, filters and lists by, with the start of the description (`snippet`); a job whose full
// text is here is marked `fullText`, and only its own page asks for it. Without D1, or when it can't answer, pages
// show the start of the description as before.
//
// D1 is reached over Cloudflare's API, which allows 1,200 requests per 5 minutes: job pages are cached until they
// change, and the job engine saves many texts per request.

const MAX_TEXT = 20_000;
const TIMEOUT_MS = 8_000;
// Rows per request when saving.
export const TEXT_BATCH = 20;

type Statement = { sql: string; params?: string[] };
type Answer = { success?: boolean; errors?: { message?: string }[]; result?: { success?: boolean; results?: Record<string, unknown>[] }[] | null };

function config() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const database = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim();
  const token = process.env.CLOUDFLARE_D1_TOKEN?.trim();
  if (!account || !database || !token) return null;
  // The demo and the tests answer for D1 on this machine (scripts/demo-d1.mjs).
  const base = process.env.D1_API_BASE?.trim() || "https://api.cloudflare.com/client/v4";
  return { url: `${base}/accounts/${account}/d1/database/${database}/query`, token };
}

export const jobTextEnabled = () => config() !== null;

class D1Error extends Error {
  constructor(message: string, public retry: boolean) {
    super(message);
  }
}

async function ask(batch: Statement[]) {
  const c = config();
  if (!c) throw new D1Error("D1 isn't set up.", false);
  let res: Response;
  try {
    res = await fetch(c.url, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${c.token}` },
      body: JSON.stringify({ batch }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    throw new D1Error(`D1 didn't answer (${(err as Error)?.name ?? "error"}).`, true);
  }
  const data = (await res.json().catch(() => null)) as Answer | null;
  if (!res.ok || !data?.success || !data.result) throw new D1Error(`D1 answered ${res.status}: ${data?.errors?.[0]?.message ?? "no reason given"}`, res.status >= 500);
  return data.result;
}

// Once more after a moment when Cloudflare hiccups; a refusal (a bad token, too many requests, a full database) stands.
async function query(batch: Statement[]) {
  try {
    return await ask(batch);
  } catch (err) {
    if (!(err as D1Error).retry) throw err;
    await new Promise((r) => setTimeout(r, 500));
    return ask(batch);
  }
}

// One job's full text; null when there is none. Throws when D1 can't say.
export async function readJobText(slug: string): Promise<string | null> {
  const [answer] = await query([{ sql: "SELECT text FROM job_text WHERE slug = ?", params: [slug] }]);
  const text = answer?.results?.[0]?.text;
  return typeof text === "string" && text ? text : null;
}

// Saves texts, and returns the slugs that were saved. Never throws: a job without its full text still has its start.
export async function saveJobTexts(rows: { slug: string; text: string }[]): Promise<string[]> {
  if (!jobTextEnabled()) return [];
  const saved: string[] = [];
  for (let i = 0; i < rows.length; i += TEXT_BATCH) {
    const part = rows.slice(i, i + TEXT_BATCH);
    try {
      await query([
        { sql: "CREATE TABLE IF NOT EXISTS job_text (slug TEXT PRIMARY KEY, text TEXT NOT NULL) WITHOUT ROWID" },
        ...part.map((r) => ({ sql: "INSERT INTO job_text (slug, text) VALUES (?, ?) ON CONFLICT (slug) DO UPDATE SET text = excluded.text", params: [r.slug, r.text.slice(0, MAX_TEXT)] })),
      ]);
      saved.push(...part.map((r) => r.slug));
    } catch (err) {
      console.error(`Full descriptions not saved for ${part.length} jobs:`, (err as Error).message);
    }
  }
  return saved;
}

// Removes texts; false when D1 didn't confirm it.
export async function deleteJobTexts(slugs: string[]): Promise<boolean> {
  if (!slugs.length) return true;
  try {
    // At most 100 values fit in one D1 statement.
    for (let i = 0; i < slugs.length; i += 100) {
      const part = slugs.slice(i, i + 100);
      await query([{ sql: `DELETE FROM job_text WHERE slug IN (${part.map(() => "?").join(", ")})`, params: part }]);
    }
    return true;
  } catch (err) {
    console.error("Old full descriptions not removed:", (err as Error).message);
    return false;
  }
}
