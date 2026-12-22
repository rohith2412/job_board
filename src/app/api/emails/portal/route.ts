import { NextResponse } from "next/server";
import { emailsAccount, openPortal } from "@/lib/email-subscriptions";

// Stripe's page to change the card or cancel. Works even if the emails are taken off sale: people must always be able
// to cancel.
export async function POST(req: Request) {
  const account = await emailsAccount();
  if (!account) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  try {
    return NextResponse.json({ url: await openPortal(account, new URL(req.url).origin) });
  } catch (err) {
    console.error("Hiring emails: portal failed:", err);
    return NextResponse.json({ error: "This isn't working right now. Try again in a minute." }, { status: 502 });
  }
}
