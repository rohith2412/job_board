import type { EmailPlan } from "@/lib/email-plans";

// Auto apply: the browser extension (extension/) sends applications by itself. Free accounts get a few a day, Premium
// gets these limits. `product` is missing until the plans are made in the live Stripe account; they're sold by name then.
export type ApplyPlan = Omit<EmailPlan, "product"> & { product?: string };
export const APPLY_PLANS: ApplyPlan[] = [
  { id: "quarter", name: "3 months", price: 29, months: 3, every: "every 3 months", note: "$9.67 a month", best: true },
  { id: "month", name: "1 month", price: 12, months: 1, every: "every month", note: "Billed monthly" },
];

// Marks these checkouts and subscriptions in Stripe, beside the hiring emails' "hiring_emails".
export const APPLY_PRODUCT = "auto_apply";

export type Tier = "free" | "premium";
// `tries` is how many forms may be attempted in a day, sent or not.
export const LIMITS: Record<Tier, { day: number; month: number; tries: number }> = {
  free: { day: 3, month: Infinity, tries: 30 },
  premium: { day: 50, month: 1000, tries: 200 },
};
