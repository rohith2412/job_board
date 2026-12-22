import { NextResponse } from "next/server";
import { emailsAccount, finishCheckout, refreshPlan } from "@/lib/email-subscriptions";

// Where Stripe sends people back to: after paying (with the payment's id), or after changing the card or cancelling.
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const account = await emailsAccount();
  const paid = searchParams.get("session_id");
  try {
    if (account && paid !== null && (await finishCheckout(account, paid))) return to("/emails");
    if (account && paid === null) await refreshPlan(account);
  } catch (err) {
    console.error("Hiring emails: could not check with Stripe:", err);
  }
  // A payment that isn't confirmed yet: say so, or they might pay twice. Stripe's notice opens the list when it arrives.
  return to(paid === null ? "/emails" : "/pricing?checking=1");
}
