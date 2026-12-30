// The Salaries page's lists and how it writes pay, kept apart from lib/salaries.ts so the browser doesn't load that.
import { JOB_LEVELS } from "./job-levels";

// Pay in different currencies is never compared; each has its own lists.
export const PAY_CURRENCIES = ["USD", "CAD", "EUR", "GBP"] as const;
export type PayCurrency = (typeof PAY_CURRENCIES)[number];
export const PAY_LEVELS = ["All levels", "Internship", ...JOB_LEVELS] as const;
export type PayLevel = (typeof PAY_LEVELS)[number];

// The middle job's pay, and where the middle half sits. A job counts as the middle of its own range.
export type PayStat = { low: number; mid: number; high: number; jobs: number };
export type PayRow = PayStat & { name: string; slug: string };
// A row with its pay at every 5% of its jobs, lowest first, to place someone's own pay among them.
export type PayMarks = PayStat & { marks: number[] };
export type TopJob = { slug: string; title: string; company: string; location: string; min: number; max: number };
export type PayGroup = PayStat & { roles: PayRow[]; companies: PayRow[]; top: TopJob[] };
export type NamedSlug = { name: string; slug: string };
// `find` is what the page's search looks through: every role and company with enough jobs that state their pay.
export type Salaries = { asOf: string; jobs: number; companies: number; groups: Record<PayCurrency, Partial<Record<PayLevel, PayGroup>>>; find: { roles: NamedSlug[]; companies: NamedSlug[] } };

// One role's own page. Internships have no levels.
export type RolePay = PayMarks & { levels: (PayMarks & { name: PayLevel })[]; places: PayRow[]; companies: PayRow[]; top: TopJob[] };
export type RoleSalaries = { asOf: string; jobs: number; companies: number; groups: Partial<Record<PayCurrency, RolePay>> };
// A search's jobs: the place it was read as naming, if any, and whether they pay by the hour (internships).
export type PaySearch = RoleSalaries & { place: string | null; hourly: boolean };
// What one company pays for each role, by the year, in the currency most of its jobs use.
export type CompanyPay = PayStat & { currency: PayCurrency; roles: PayRow[] };

const SIGNS: Record<PayCurrency, string> = { USD: "$", CAD: "CA$", EUR: "€", GBP: "£" };
// "$150K" a year, "$42.50" an hour.
export const payText = (v: number, currency: PayCurrency, hourly: boolean) =>
  SIGNS[currency] + (hourly ? v.toFixed(2).replace(/\.00$/, "") : v >= 1_000_000 ? `${+(v / 1_000_000).toFixed(2)}M` : `${Math.round(v / 1_000)}K`);
export const rangeText = (min: number, max: number, currency: PayCurrency, hourly: boolean) => {
  const [a, b] = [payText(min, currency, hourly), payText(max, currency, hourly)];
  return a === b ? a : `${a} – ${b}`;
};

// What someone typed as their pay: "120000", "$120,000", "120k". By the year, "120" means 120 thousand.
export function typedPay(text: string, hourly: boolean): number | null {
  const m = text.replace(/[\s,$£€]|CA/gi, "").match(/^(\d+(?:\.\d+)?)(k?)$/i);
  if (!m) return null;
  const v = parseFloat(m[1]) * (m[2] || (!hourly && parseFloat(m[1]) < 1_000) ? 1_000 : 1);
  return v > 0 ? v : null;
}

// How many jobs in a hundred pay less than this, from the pay at every 5%.
export function payRank(marks: number[], v: number): number {
  const last = marks.length - 1;
  if (v <= marks[0]) return 0;
  if (v > marks[last]) return 100;
  const i = marks.findIndex((m) => m >= v);
  const share = (i - 1 + (v - marks[i - 1]) / (marks[i] - marks[i - 1])) / last;
  return Math.round(share * 100);
}

// The class around every pay figure that needs signing in, named to search engines so locked isn't taken for hidden.
export const PAY_CLASS = "pay-locked";
export const lockedPayJsonLd = (page: { name: string; path: string; updated?: string }) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: page.name,
  url: `https://www.reblet.com${page.path}`,
  ...(page.updated && { dateModified: page.updated }),
  isAccessibleForFree: false,
  hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: `.${PAY_CLASS}` },
});

// Text, pay, text, pay, text: "The middle pays ", "$224K", " a year."
export const splitPay = (text: string) => text.split(/((?:CA\$|[$€£])\d(?:[\d.,]*\d)?[KM]?(?: – (?:CA\$|[$€£])\d(?:[\d.,]*\d)?[KM]?)?)(?![\d])/);
