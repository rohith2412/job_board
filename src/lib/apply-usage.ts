import { LIMITS, type Tier } from "@/lib/apply-plans";

// Counting auto apply's applications. The extension asks for a pass before it sends each one, and says afterwards how it
// went. Only confirmed ones count, so a form that fails never costs anyone one of theirs.
export type Pass = { id: string; host: string; at: number };
export type Usage = { day: string; dayUsed: number; tries: number; month: string; monthUsed: number; passes: Pass[]; browser: string };
export const NO_USAGE: Usage = { day: "", dayUsed: 0, tries: 0, month: "", monthUsed: 0, passes: [], browser: "" };

// A pass holds a place this long while the company's page answers. One reported later still counts.
const HOLD_MS = 3 * 60_000;
const KEEP = 20;

// Days and months are UTC, the same for everyone.
export function current(u: Usage, now: number): Usage {
  const iso = new Date(now).toISOString(), day = iso.slice(0, 10), month = iso.slice(0, 7);
  return { ...u, day, month, ...(u.day !== day && { dayUsed: 0, tries: 0 }), ...(u.month !== month && { monthUsed: 0 }) };
}
export const nextDay = (now: number) => new Date(now).setUTCHours(24, 0, 0, 0);

export function left(usage: Usage, tier: Tier, now: number) {
  const u = current(usage, now), max = LIMITS[tier];
  const month = Math.max(0, max.month - u.monthUsed);
  return { day: u.tries >= max.tries ? 0 : Math.max(0, Math.min(max.day - u.dayUsed, month)), month };
}

// "pending": the last places are held by forms that haven't answered yet. "elsewhere": started in another browser since.
export type Refusal = "limit" | "pending" | "elsewhere";

export function takePass(usage: Usage, tier: Tier, ask: { browser: string; host: string; id: string }, now: number): { usage: Usage; no?: Refusal } {
  const u = current(usage, now);
  if (u.browser !== ask.browser) return { usage: u, no: "elsewhere" };
  const free = left(u, tier, now).day;
  if (!free) return { usage: u, no: "limit" };
  if (u.passes.filter((p) => now - p.at < HOLD_MS).length >= free) return { usage: u, no: "pending" };
  return { usage: { ...u, tries: u.tries + 1, passes: [...u.passes, { id: ask.id, host: ask.host, at: now }].slice(-KEEP) } };
}

// Each pass can be used once. `pass` is null for one we don't know.
export function spendPass(usage: Usage, id: string, sent: boolean, now: number): { usage: Usage; pass: Pass | null } {
  const u = current(usage, now), pass = u.passes.find((p) => p.id === id) ?? null;
  if (!pass) return { usage: u, pass };
  const one = sent ? 1 : 0;
  return { usage: { ...u, dayUsed: u.dayUsed + one, monthUsed: u.monthUsed + one, passes: u.passes.filter((p) => p !== pass) }, pass };
}

// Job sites whose forms auto apply knows well. Free accounts are only sent there, and Premium goes there first.
const KNOWN_SITES = ["job-boards.greenhouse.io", "job-boards.eu.greenhouse.io", "boards.greenhouse.io", "jobs.ashbyhq.com"];
const ENOUGH = 50, GOOD = 0.8;
// One that starts failing is left out by itself, once enough forms say so that one person can't cause it.
export const reliableSites = (counts: { _id: string; sent: number; failed: number }[]) =>
  KNOWN_SITES.filter((host) => {
    const c = counts.find((s) => s._id === host);
    return !c || c.sent + c.failed < ENOUGH || c.sent / (c.sent + c.failed) >= GOOD;
  });
