// Creator monetization: what a creator has to reach before payouts unlock, and when payouts happen.
// Shared by the API and the page, so the numbers on screen are the ones the server checks.

export const MONETIZATION = {
  // "Three months", counted as a rolling window that ends today.
  windowDays: 90,
  // Both goals, within the window: times a creator's posts were shown in someone's feed, and a run of days in a
  // row with at least one post (days in the creator's own timezone).
  requirements: {
    impressions: 5_000,
    streak: 50,
  },
  // How far back the posting calendar goes.
  calendarDays: 26 * 7,
} as const;

export type MonetizationRequirement = keyof typeof MONETIZATION.requirements;

export type MonetizationStatus = {
  eligible: boolean;
  nextPayout: string; // YYYY-MM-DD (UTC), the next 1st of the month
  requirements: Record<MonetizationRequirement, { target: number; value: number }>;
  // Posts per day (YYYY-MM-DD in the creator's timezone) for the calendar; days without posts are left out.
  calendar: Record<string, number>;
  today: string;
  // Days in a row up to today (or yesterday, if they haven't posted yet today).
  currentStreak: number;
};

const DAY_MS = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

// The streak that counts toward the goal: the longest run of posting days inside the window.
export function streaks(calendar: Record<string, number>, today: string, windowDays: number) {
  let best = 0;
  let run = 0;
  for (let i = windowDays - 1; i >= 0; i--) {
    run = calendar[addDays(today, -i)] ? run + 1 : 0;
    best = Math.max(best, run);
  }
  let current = 0;
  for (let d = calendar[today] ? today : addDays(today, -1); calendar[d]; d = addDays(d, -1)) current++;
  return { best, current };
}

// Payouts go out on the 1st of every month: the next one after today (UTC).
export function nextPayoutDate(now = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 10);
}
