// Everything Reblet sells to job seekers under one price: the hiring emails and auto apply Premium. One Stripe
// subscription, saved as the plan of both (their `plan` is then one of these ids), so each works as if bought by itself.
export const BUNDLE_PRODUCT = "everything";
export type BundlePlanId = "all-year" | "all-month";
export type BundlePlan = { id: BundlePlanId; name: string; price: number; months: number; every: string; note: string };
export const BUNDLE_PLANS: BundlePlan[] = [
  { id: "all-year", name: "1 year", price: 149, months: 12, every: "every year", note: "$12.42 a month" },
  { id: "all-month", name: "1 month", price: 20, months: 1, every: "every month", note: "Billed monthly" },
];
export const isBundle = (plan: string | undefined): plan is BundlePlanId => plan === "all-year" || plan === "all-month";
