// Reads a job's pay text ("$110K – $150K • Offers Equity", "CA$26–CA$32 per hour") into numbers, for Google's job data
// and the pay figures on the list pages. Null when the text doesn't clearly say: no figure is better than a wrong one.
export type Pay = { min: number; max: number; unit: "HOUR" | "DAY" | "WEEK" | "MONTH" | "YEAR"; currency: "USD" | "CAD" | "GBP" | "EUR" | null };

const UNITS: [RegExp, Pay["unit"]][] = [
  [/(\/|\bper\b|\ban?\b)\s*-?\s*h(ou)?rs?\b|\bhourly\b/i, "HOUR"],
  [/(\/|\bper\b|\ba\b)\s*day\b|\bdaily\b/i, "DAY"],
  [/(\/|\bper\b|\ba\b)\s*w(ee)?k\b|\bweekly\b/i, "WEEK"],
  [/(\/|\bper\b|\ba\b)\s*mo(nth)?\b|\bmonthly\b/i, "MONTH"],
  [/(\/|\bper\b|\ba\b)\s*(y(ea)?r|annum)\b|\b(yearly|annual(ly)?)\b/i, "YEAR"],
];
// What a full-time job could pay in each unit; anything outside is a misread, not a salary.
const SANE: Record<Pay["unit"], [number, number]> = { HOUR: [5, 1_000], DAY: [40, 10_000], WEEK: [200, 50_000], MONTH: [500, 200_000], YEAR: [10_000, 5_000_000] };

export function parsePay(text: string | undefined): Pay | null {
  // Equity, bonuses and notes come after the first "•".
  const base = (text ?? "").split("•")[0].trim();
  const found = [...base.matchAll(/(\d[\d,]*(?:\.\d+)?)\s*([km])?(?![a-z\d%])/gi)].slice(0, 2);
  if (!found.length || /%/.test(base)) return null;
  const scale = (s: string | undefined) => (s ? (s.toLowerCase() === "k" ? 1_000 : 1_000_000) : 1);
  const nums = found.map((m) => ({ n: parseFloat(m[1].replace(/,/g, "")), s: m[2] }));
  const last = nums[nums.length - 1];
  // "$110 – $150K": the K belongs to both.
  const [min, max = min] = nums.map(({ n, s }) => n * scale(s ?? (n < 1_000 && n < last.n + 1 ? last.s : undefined)));
  const unit = UNITS.find(([re]) => re.test(base))?.[1] ?? (min >= 10_000 ? "YEAR" : max <= 250 ? "HOUR" : null);
  if (!unit || !(min <= max) || min < SANE[unit][0] || max > SANE[unit][1]) return null;
  const currency = /CA\$|C\$|\bCAD\b/.test(text!) ? "CAD" : /US\$|\bUSD\b/.test(text!) ? "USD" : base.includes("£") ? "GBP" : base.includes("€") ? "EUR" : null;
  return { min, max, unit, currency };
}
