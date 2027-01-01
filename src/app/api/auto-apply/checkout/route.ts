import { NextResponse } from "next/server";
import { APPLY_PLANS } from "@/lib/apply-plans";
import { applyAccess, startApplyCheckout } from "@/lib/apply-subscriptions";

// Starts paying for auto apply Premium. Answers with where to go next.
export async function POST(req: Request) {
  const { account, onSale, unpaid } = await applyAccess();
  if (!onSale && !unpaid) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const plan = (await req.json().catch(() => null))?.plan;
  if (!APPLY_PLANS.some((p) => p.id === plan)) return NextResponse.json({ error: "Pick a plan" }, { status: 400 });
  try {
    return NextResponse.json({ url: await startApplyCheckout(account, plan, new URL(req.url).origin) });
  } catch (err) {
    console.error("Auto apply: checkout failed:", err);
    return NextResponse.json({ error: "Payment isn't working right now. Nothing was charged. Try again in a minute." }, { status: 502 });
  }
}
