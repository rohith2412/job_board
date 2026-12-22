import { NextResponse } from "next/server";
import { EMAIL_PLANS } from "@/lib/email-plans";
import { emailsAccess, emailsAccount, startCheckout } from "@/lib/email-subscriptions";

// Starts paying for the hiring emails. Answers with where to go next.
export async function POST(req: Request) {
  if ((await emailsAccess()).state === "hidden") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const account = await emailsAccount();
  if (!account) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const plan = (await req.json().catch(() => null))?.plan;
  if (!EMAIL_PLANS.some((p) => p.id === plan)) return NextResponse.json({ error: "Pick a plan" }, { status: 400 });
  try {
    return NextResponse.json({ url: await startCheckout(account, plan, new URL(req.url).origin) });
  } catch (err) {
    console.error("Hiring emails: checkout failed:", err);
    return NextResponse.json({ error: "Payment isn't working right now. Nothing was charged. Try again in a minute." }, { status: 502 });
  }
}
