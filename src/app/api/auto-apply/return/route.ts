import { NextResponse } from "next/server";
import { applyAccount, finishApplyCheckout, refreshApplyPlan } from "@/lib/apply-subscriptions";

const PAYMENT = /^cs_\w+$/;

// Where Stripe sends people back to: after paying (with the payment's id), or after changing the card or cancelling.
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const { account } = await applyAccount();
  const paid = searchParams.get("session_id");
  // Not confirmed yet: that page keeps checking, and shows no plans, or they might pay twice.
  const waiting = paid !== null && PAYMENT.test(paid) ? `/auto-apply?checking=${paid}` : "/auto-apply";
  if (!account) return to(waiting);
  try {
    if (paid && (await finishApplyCheckout(account, paid))) return to("/auto-apply");
    if (!paid) await refreshApplyPlan(account);
  } catch (err) {
    console.error("Auto apply: could not check with Stripe:", err);
  }
  return to(waiting);
}

// The same check again, from that page.
export async function POST(req: Request) {
  const { account } = await applyAccount();
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const paid = (await req.json().catch(() => null))?.session_id;
  if (typeof paid !== "string" || !PAYMENT.test(paid)) return NextResponse.json({ error: "No such payment" }, { status: 400 });
  try {
    return NextResponse.json({ open: await finishApplyCheckout(account, paid) });
  } catch (err) {
    console.error("Auto apply: could not check with Stripe:", err);
    return NextResponse.json({ open: false });
  }
}
