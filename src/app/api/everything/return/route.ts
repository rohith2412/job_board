import { NextResponse } from "next/server";
import { applyAccount } from "@/lib/apply-subscriptions";
import { finishBundleCheckout } from "@/lib/bundle-subscriptions";

const PAYMENT = /^cs_\w+$/;

// Where Stripe sends people back to after paying, with the payment's id.
export async function GET(req: Request) {
  const { origin, searchParams } = new URL(req.url);
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const paid = searchParams.get("session_id");
  if (!paid || !PAYMENT.test(paid)) return to("/pricing");
  const { account } = await applyAccount();
  try {
    if (account && (await finishBundleCheckout(account, paid))) return to("/pricing");
  } catch (err) {
    console.error("Everything plan: could not check with Stripe:", err);
  }
  // Not confirmed yet: that page keeps checking, and shows no plans, or they might pay twice.
  return to(`/pricing?all=checking&checking=${paid}`);
}

// The same check again, from that page.
export async function POST(req: Request) {
  const { account } = await applyAccount();
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const paid = (await req.json().catch(() => null))?.session_id;
  if (typeof paid !== "string" || !PAYMENT.test(paid)) return NextResponse.json({ error: "No such payment" }, { status: 400 });
  try {
    return NextResponse.json({ open: await finishBundleCheckout(account, paid) });
  } catch (err) {
    console.error("Everything plan: could not check with Stripe:", err);
    return NextResponse.json({ open: false });
  }
}
