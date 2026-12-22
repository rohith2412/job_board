import { NextResponse } from "next/server";
import Stripe from "stripe";
import { receiveNotice } from "@/lib/email-subscriptions";

// Stripe's notices: paid, renewed, payment failed, cancelled. Any error but a bad signature answers 500, so Stripe
// sends the notice again later.
export async function POST(req: Request) {
  try {
    await receiveNotice(await req.text(), req.headers.get("stripe-signature") ?? "");
    return NextResponse.json({ received: true });
  } catch (err) {
    if (err instanceof Stripe.errors.StripeSignatureVerificationError) return NextResponse.json({ error: "Bad signature" }, { status: 400 });
    console.error("Hiring emails: Stripe notice failed:", err);
    return NextResponse.json({ error: "Try again" }, { status: 500 });
  }
}
