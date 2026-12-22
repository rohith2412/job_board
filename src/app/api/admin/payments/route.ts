import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { paymentView, savePaymentSettings } from "@/lib/payment-settings";

const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// The hiring emails' Stripe settings for the admin page. The secrets go in and never come back out.
export async function GET() {
  if (!(await isAdmin())) return answer({ error: "Unauthorized" }, 401);
  return answer(await paymentView());
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return answer({ error: "Unauthorized" }, 401);
  const change = await req.json().catch(() => null);
  if (!change || typeof change !== "object") return answer({ error: "Nothing to save" }, 400);
  const error = await savePaymentSettings(change);
  return error ? answer({ error }, 400) : answer(await paymentView());
}
