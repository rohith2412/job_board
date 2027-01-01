import { NextResponse } from "next/server";
import { applyAccount, passResult } from "@/lib/apply-subscriptions";

// How an application went. Only confirmed ones count against the person's limit.
export async function POST(req: Request) {
  const { account } = await applyAccount();
  if (!account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const { pass, result } = (await req.json().catch(() => null)) ?? {};
  if (typeof pass !== "string" || !["sent", "failed", "back"].includes(result)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  await passResult(account, pass, result);
  return NextResponse.json({ ok: true });
}
