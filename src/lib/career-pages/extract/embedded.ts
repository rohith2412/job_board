import { detectFromUrl, isJobBoardSystem, type Detected } from "../detect";

// Hosts of the job-board systems we read; a company page that links to or loads one of these runs its jobs there.
const ATS_URL =
  /https?:\/\/(?:[a-z0-9-]+\.)*(?:greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com|myworkdayjobs\.com|workable\.com|recruitee\.com|teamtailor\.com|personio\.(?:de|com)|bamboohr\.com|jobvite\.com)[^\s"'<>\\)]*/gi;

// The job-board system a company's own career page uses, found from the links and scripts on it: the one it
// mentions most. Null when it mentions none.
export function detectEmbedded(html: string): Detected | null {
  const counts = new Map<string, { found: Detected; n: number }>();
  for (const m of html.replace(/&amp;/g, "&").matchAll(ATS_URL)) {
    const found = detectFromUrl(m[0]);
    if (!isJobBoardSystem(found.type) || !found.token) continue;
    // Greenhouse's embed script and API addresses aren't the board itself.
    if (found.type === "greenhouse" && ["embed", "v1", "api", "js"].includes(found.token)) continue;
    const key = `${found.type}:${found.token.toLowerCase()}`;
    const entry = counts.get(key) ?? { found, n: 0 };
    entry.n++;
    counts.set(key, entry);
  }
  let best: { found: Detected; n: number } | null = null;
  for (const e of counts.values()) if (!best || e.n > best.n) best = e;
  return best?.found ?? null;
}
