// Tells Bing the moment a job page goes up or comes down, through IndexNow (indexnow.org), so it needn't wait to find
// the change in the sitemap. Free, with no account. Bing passes the notices on to the other search engines that take part.
//
// The Mac's hourly run (scripts/local-jobs.mjs) calls this with the job pages it just had the site refresh: new jobs, and
// closed ones (their pages answer 404, which IndexNow asks to be told too). IndexNow wants only pages that really changed,
// and none from before it was set up: the sitemap has those.
//
// The key proves the notices come from this site: Bing reads it back at reblet.com/<key>.txt (public/<key>.txt), so it
// isn't a secret. Until that file is live, nothing is sent.
export const INDEXNOW_KEY = "b704c1df4240c8c4a50c8a6ab038ac06";
const HOST = "www.reblet.com";
const ENDPOINT = "https://www.bing.com/indexnow";
// The most IndexNow takes in one request; also the most kept waiting (the sitemap still lists the rest).
const PER_REQUEST = 10_000;

export type IndexNowState = { waiting: string[]; notBefore?: number };
export type IndexNowResult = { state: IndexNowState; sent: number; note: string | null; problem: string | null };
type Answer = { ok: boolean; status: number; text(): Promise<string>; headers: { get(name: string): string | null } };
type Fetcher = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal }) => Promise<Answer>;

// The job pages among the pages a run refreshed, as full addresses. The list pages change all day long, so they're left out.
const LISTS = new Set(["in", "roles", "remote", "internships", "new-grad"]);
export function jobPageUrls(paths: string[]): string[] {
  return paths.flatMap((p) => {
    const slug = p.match(/^\/jobs\/([^/?#]+)$/)?.[1];
    return slug && !LISTS.has(slug) ? [`https://${HOST}/jobs/${slug}`] : [];
  });
}

const HOUR = 3_600_000;
function retryAt(header: string | null, now: number): number {
  const seconds = Number(header);
  const at = header && Number.isFinite(seconds) ? now + seconds * 1000 : Date.parse(header ?? "");
  return at > now ? at : now + HOUR;
}

export async function tellIndexNow(before: IndexNowState | undefined, urls: string[], opts: { fetcher?: Fetcher; now?: number } = {}): Promise<IndexNowResult> {
  const fetcher = opts.fetcher ?? (fetch as unknown as Fetcher);
  const now = opts.now ?? Date.now();
  const waiting = [...new Set([...urls, ...(before?.waiting ?? [])])].slice(0, PER_REQUEST);
  const keep = (note: string | null, problem: string | null = null, notBefore?: number): IndexNowResult => ({ state: { waiting, ...(notBefore && { notBefore }) }, sent: 0, note, problem });
  const drop = (note: string | null, problem: string | null = null): IndexNowResult => ({ state: { waiting: [] }, sent: 0, note, problem });
  if (!waiting.length) return drop(null);
  if (before?.notBefore && before.notBefore > now) return keep("asked to wait, sending later", null, before.notBefore);

  try {
    const file = await fetcher(`https://${HOST}/${INDEXNOW_KEY}.txt`, { signal: AbortSignal.timeout(15_000) });
    if (file.status === 404) return drop("not sent, the key file isn't on the site yet");
    if (!file.ok || (await file.text()).trim() !== INDEXNOW_KEY) return keep(null, `couldn't read the key file on the site (${file.status})`);

    const res = await fetcher(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, urlList: waiting }),
      signal: AbortSignal.timeout(30_000),
    });
    if (res.ok) return { state: { waiting: [] }, sent: waiting.length, note: null, problem: null };
    if (res.status === 429) return keep("too many notices for now, sending later", null, retryAt(res.headers.get("retry-after"), now));
    // A request Bing calls wrong would be refused again next time.
    if (res.status === 400 || res.status === 422) return drop(null, `refused the notices (${res.status})`);
    return keep(null, `answered ${res.status}`);
  } catch (e) {
    return keep(null, e instanceof Error ? e.message : String(e));
  }
}
