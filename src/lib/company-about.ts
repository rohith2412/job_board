// What a company says it does, in one or two sentences of its own, found in its job posts. Most companies open every post
// with the same line ("Wallapop is a Barcelona based scale-up..."), so the line that the most posts share wins.
import { cleanSnippet } from "@/lib/utils";

const DOES =
  "is|are|was|helps?|builds?|provides?|develops?|makes?|offers?|operates?|creates?|delivers?|designs?|connects?|powers?|gives?|enables?|brings?|speciali[sz]es|manufactures?|serves?|supports?|transforms?|combines?|runs?|owns?|partners?";
// Lines about the vacancy, the law or the application, not about the company.
const NOT_ABOUT =
  /\b(hiring|looking for|seeking|searching for|recruit\w*|equal|employer|applicants?|candidates?|accommodat\w*|discriminat\w*|opportunit\w*|vacanc\w*|scams?|fraud\w*|e-?verify|visas?|sponsor\w*|privacy|committed to|dedicated to creating|proud|excited|thrilled|setting up|cross-functional|this role|this position|you|your)\b/i;
const MIN = 40;
const MAX = 320;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function companyAbout(company: string, snippets: string[]): string | null {
  const name = company.trim();
  if (!name) return null;
  const about = new RegExp(`^${escape(name)}(?:,? (?:inc|llc|ltd|gmbh)\\.?)?(?: \\([^)]{1,40}\\))?,? (?:${DOES})\\b`, "i");
  const found = new Map<string, { posts: number; at: number }>();
  for (const snippet of snippets) {
    // Sentences, wherever a heading or a line break came before them.
    const lines = snippet.split(/\n+/).flatMap((l) => cleanSnippet(l).split(/(?<=[.!?])\s+(?=[\p{Lu}\d"“])/u));
    const seen = new Set<string>();
    lines.forEach((line, at) => {
      const s = line.replace(/^(?:about(?: us| the company)?|company (?:overview|description)|who we are)\s*[:–-]?\s+/i, "").trim();
      if (s.length < MIN || s.length > MAX || !/[.!]$/.test(s) || !about.test(s) || NOT_ABOUT.test(s) || seen.has(s)) return;
      seen.add(s);
      const f = found.get(s);
      found.set(s, { posts: (f?.posts ?? 0) + 1, at: Math.min(f?.at ?? at, at) });
    });
  }
  const best = [...found].sort((a, b) => b[1].posts - a[1].posts || a[1].at - b[1].at);
  if (!best.length) return null;
  const [first, second] = best;
  // A second line only if it is as common as the first, so it isn't about one job, and says something else.
  const opening = (line: string) => line.toLowerCase().split(/\s+/).slice(0, name.split(/\s+/).length + 3).join(" ");
  const adds = second && second[1].posts > 1 && second[1].posts === first[1].posts && opening(second[0]) !== opening(first[0]);
  return adds && first[0].length + second[0].length < MAX ? `${first[0]} ${second[0]}` : first[0];
}
