// Creator monetization: what a creator has to reach before payouts unlock, and when payouts happen.
// Shared by the API and the page, so the numbers on screen are the ones the server checks.

export const MONETIZATION = {
  // "Three months", counted as a rolling window that ends today.
  windowDays: 90,
  requirements: {
    impressions: 1_000_000,
    views: 500_000,
  },
} as const;

export type MonetizationRequirement = keyof typeof MONETIZATION.requirements;

export type MonetizationStatus = {
  eligible: boolean;
  nextPayout: string; // YYYY-MM-DD (UTC), the next 1st of the month
  requirements: Record<MonetizationRequirement, { target: number; value: number }>;
};

// Payouts go out on the 1st of every month: the next one after today (UTC).
export function nextPayoutDate(now = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return next.toISOString().slice(0, 10);
}
