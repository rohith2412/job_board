// The companies with open jobs, sorted for /companies (the biggest) and /companies/browse/<letter> (all of them, a
// letter at a time: over 6,000 on one page made it 11 MB, more than people or search engines will read).
import { prettyLocation } from "@/lib/place-names";
import { slugifyCompany } from "@/lib/utils";

export type CompanyRow = { name: string; slug: string; count: number; locations: string[] };
export const OTHER = "0-9";
export const LETTERS = [..."abcdefghijklmnopqrstuvwxyz", OTHER];

export const letterPath = (letter: string) => `/companies/browse/${letter}`;
export const letterOf = (slug: string) => (/^[a-z]/.test(slug) ? slug[0] : OTHER);

// One row per company page: names that lead to the same address ("ASG" and "-ASG-") share it, and a name with no Latin
// letters or digits has none.
export function companyRows(companies: { company: string; count: number; locations: string[] }[]): CompanyRow[] {
  const rows = new Map<string, CompanyRow>();
  for (const c of companies) {
    const slug = slugifyCompany(c.company);
    if (slug && !rows.has(slug)) rows.set(slug, { name: c.company, slug, count: c.count, locations: [...new Set(c.locations.map(prettyLocation))].slice(0, 3) });
  }
  return [...rows.values()].sort((a, b) => (a.slug < b.slug ? -1 : 1));
}

export const biggest = (rows: CompanyRow[], n: number) => [...rows].sort((a, b) => b.count - a.count || (a.slug < b.slug ? -1 : 1)).slice(0, n);
export const lettersWith = (rows: CompanyRow[]) => LETTERS.filter((l) => rows.some((r) => letterOf(r.slug) === l));
