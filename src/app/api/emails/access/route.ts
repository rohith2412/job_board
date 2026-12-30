import { NextResponse } from "next/server";
import { emailsAccess } from "@/lib/email-subscriptions";

// For the account menu: whether to show the hiring emails, and the plan's page (a pretend plan in the demo has none, nor does the admin without a plan).
export async function GET() {
  const { state, plan } = await emailsAccess();
  return NextResponse.json({ state, manage: (state === "open" || state === "unpaid") && plan !== null && plan.subscriptionId !== "demo" }, { headers: { "Cache-Control": "private, no-store" } });
}
