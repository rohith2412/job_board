import { NextResponse } from "next/server";
import { emailsAccount, finishCheckout, refreshPlan } from "@/lib/email-subscriptions";

const PAYMENT = /^cs_\w+$/;

// Where Stripe sends people back to: after paying (with the payment's id), or after changing the card or cancelling.
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const account = await emailsAccount();
  const paid = searchParams.get("session_id");
  if (paid !== null && !PAYMENT.test(paid)) return to("/pricing");
  // Not confirmed yet: that page keeps checking, and shows no plans, or they might pay twice.
  const waiting = `/pricing?checking=${paid}`;
  if (!account) return to(`/login?callbackUrl=${encodeURIComponent(paid ? waiting : "/emails")}`);
  try {
    if (paid && (await finishCheckout(account, paid))) return to("/emails?welcome=1");
    if (!paid) await refreshPlan(account);
  } catch (err) {
    console.error("Hiring emails: could not check with Stripe:", err);
  }
  return to(paid ? waiting : "/emails");
}

// The same check again, from that page.
export async function POST(req: Request) {
  const account = await emailsAccount();
  if (!account) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const paid = (await req.json().catch(() => null))?.session_id;
  if (typeof paid !== "string" || !PAYMENT.test(paid)) return NextResponse.json({ error: "No such payment" }, { status: 400 });
  try {
    return NextResponse.json({ open: await finishCheckout(account, paid) });
  } catch (err) {
    console.error("Hiring emails: could not check with Stripe:", err);
    return NextResponse.json({ open: false });
  }
}
