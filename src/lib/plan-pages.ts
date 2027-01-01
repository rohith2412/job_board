import { APPLY_PLANS, type ApplyPlan } from "@/lib/apply-plans";
import { EMAIL_PLANS } from "@/lib/email-plans";

// The two things Reblet sells by subscription, for the buttons and pages they share. `google`: only for accounts signed
// in with Google.
export type PlanPage = { api: string; page: string; home: string; paid: string; plans: ApplyPlan[]; button: string; demo: string; opens: string; google: boolean };
export const PLAN_PAGES = {
  emails: { api: "/api/emails", page: "/pricing", home: "/emails", paid: "/emails?welcome=1", plans: EMAIL_PLANS, button: "Unlock", demo: "Demo: the button opens the list, nothing is charged.", opens: "the list opens", google: false },
  apply: { api: "/api/auto-apply", page: "/auto-apply", home: "/auto-apply", paid: "/auto-apply", plans: APPLY_PLANS, button: "Go Premium", demo: "Demo: the button turns Premium on, nothing is charged.", opens: "Premium turns on", google: true },
} satisfies Record<string, PlanPage>;
export type PlanKey = keyof typeof PLAN_PAGES;
