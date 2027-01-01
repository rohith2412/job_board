import { NextResponse } from "next/server";
import { applyAccount, openApplyPortal } from "@/lib/apply-subscriptions";

// Stripe's page to change the card or cancel. Works even if Premium is taken off sale: people must always be able to
// cancel.
export async function POST(req: Request) {
  const { account } = await applyAccount();
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  try {
    return NextResponse.json({ url: await openApplyPortal(account, new URL(req.url).origin) });
  } catch (err) {
    console.error("Auto apply: portal failed:", err);
    return NextResponse.json({ error: "This isn't working right now. Try again in a minute." }, { status: 502 });
  }
}
