// The plans for the hiring emails, on /pricing. `months` is how often Stripe charges the price. `product` is the plan's
// product in the live Stripe account, which its sales are listed under; the price charged is the one here.
export type EmailPlan = { id: "quarter" | "month"; name: string; price: number; months: number; every: string; note: string; product: string; best?: boolean };

export const EMAIL_PLANS: EmailPlan[] = [
  { id: "quarter", name: "3 months", price: 19, months: 3, every: "every 3 months", note: "$6.33 a month", product: "prod_VrFGrBwCdEs9cB", best: true },
  { id: "month", name: "1 month", price: 9, months: 1, every: "every month", note: "Billed monthly", product: "prod_VrFFVEdDDO1Q7i" },
];

// The monthly plan, and what a plan saves against paying its price for as long. Real money off, not a made-up "was" price.
export const MONTHLY_PLAN = EMAIL_PLANS.find((p) => p.months === 1)!;
export const planSaving = (p: EmailPlan) => MONTHLY_PLAN.price * p.months - p.price;
