import { APPLY_PLANS } from "@/lib/apply-plans";
import { EMAIL_PLANS } from "@/lib/email-plans";

// `param`: the plan picked before signing in, in the address of /pricing, where both are sold.
// The two things Reblet sells by subscription, for the buttons and pages they share. `google`: only for accounts signed
// in with Google.
type Plan = { id: string; name: string; price: number; every: string; note: string; best?: boolean };
export type PlanPage = { api: string; param: string; home: string; paid: string; plans: Plan[]; button: string; demo: string; opens: string; google: boolean };
export const PLAN_PAGES = {
  emails: { api: "/api/emails", param: "plan", home: "/emails", paid: "/emails?welcome=1", plans: EMAIL_PLANS, button: "Unlock", demo: "Demo: the button opens the list, nothing is charged.", opens: "the list opens", google: false },
  apply: { api: "/api/auto-apply", param: "apply", home: "/auto-apply", paid: "/auto-apply", plans: APPLY_PLANS, button: "Go Premium", demo: "Demo: the button turns Premium on, nothing is charged.", opens: "Premium turns on", google: true },
} satisfies Record<string, PlanPage>;
export type PlanKey = keyof typeof PLAN_PAGES;
