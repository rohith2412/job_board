import { NextResponse } from "next/server";
import { applyAccount } from "@/lib/apply-subscriptions";
import { BUNDLE_PLANS } from "@/lib/bundle-plans";
import { bundleOnSale, startBundleCheckout } from "@/lib/bundle-subscriptions";

// Starts paying for the hiring emails and auto apply together. Answers with where to go next.
export async function POST(req: Request) {
  if (!(await bundleOnSale())) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { account } = await applyAccount();
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const plan = (await req.json().catch(() => null))?.plan;
  if (!BUNDLE_PLANS.some((p) => p.id === plan)) return NextResponse.json({ error: "Pick a plan" }, { status: 400 });
  try {
    return NextResponse.json({ url: await startBundleCheckout(account, plan, new URL(req.url).origin) });
  } catch (err) {
    console.error("Everything plan: checkout failed:", err);
    return NextResponse.json({ error: "Payment isn't working right now. Nothing was charged. Try again in a minute." }, { status: 502 });
  }
}
