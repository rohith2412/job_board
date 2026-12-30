// Reads what someone typed into the salary search: "senior nurse in Texas", "swe austin", "Acme". Used in the browser for
// suggestions and on the server for the search itself.
import type { JobLevel } from "./job-levels";

export const MAX_SEARCH = 80;
export const foldText = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim();

// Short forms, and what job titles say instead.
const SHORT: Record<string, string[]> = {
  swe: ["software engineer", "software developer"], sde: ["software engineer", "software development engineer"],
  pm: ["product manager", "project manager", "program manager"], tpm: ["technical program manager"], em: ["engineering manager"],
  ml: ["machine learning"], ai: ["artificial intelligence"], ds: ["data scientist"], sre: ["site reliability"],
  qa: ["quality"], ux: ["user experience"], hr: ["human resources", "recruiter", "people operations"],
  ae: ["account executive"], sdr: ["sales development"], bdr: ["business development"], csm: ["customer success"],
  rn: ["registered nurse"], cpa: ["accountant"], ea: ["executive assistant"], fe: ["frontend", "front end"], be: ["backend", "back end"],
};
const LEVELS: [RegExp, JobLevel | "Internship"][] = [
  [/\b(internships?|interns?|co op)\b/, "Internship"],
  [/\b(entry level|new grads?|junior|jr)\b/, "Entry level"],
  [/\bmid level\b/, "Mid level"],
  [/\b(senior|sr)\b/, "Senior"],
];
const NOISE = new Set(["in", "at", "for", "the", "a", "an", "of", "and", "near", "job", "jobs", "salary", "salaries", "pay", "paid", "wage", "wages", "how", "much", "does", "do", "make", "what", "level"]);

export type SearchWords = { words: string[]; level: JobLevel | "Internship" | null };
export function readSearch(text: string): SearchWords {
  let rest = foldText(text.slice(0, MAX_SEARCH));
  const level = LEVELS.find(([re]) => re.test(rest));
  if (level) rest = rest.replace(level[0], " ");
  return { words: rest.split(" ").filter((w) => w && !NOISE.has(w)), level: level?.[1] ?? null };
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// One word as a pattern: from the start of a word ("nurs" finds "Nursing"), without its plural, or as its long forms.
// Very short words must stand alone, or "ai" would find "airline".
export function wordPattern(word: string): string {
  const long = SHORT[word];
  if (long) return `\\b(${[word, ...long].map((x) => esc(x).replace(/ /g, "[- ]?")).join("|")})\\b`;
  const stem = word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
  return `\\b${esc(stem)}${word.length <= 2 ? "(?![a-z0-9])" : ""}`;
}
export const wordTest = (words: string[]) => {
  const tests = words.map((w) => new RegExp(wordPattern(w), "i"));
  return (text: string) => tests.every((t) => t.test(text));
};
