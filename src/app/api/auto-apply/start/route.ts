import { NextResponse } from "next/server";
import { applyAccess, applySummary, startHere } from "@/lib/apply-subscriptions";

// They pressed Start in the extension: from now on it sends from this browser. Answers with the same as /access.
export async function POST(req: Request) {
  const access = await applyAccess();
  if (!access.account) return NextResponse.json({ error: "Sign in with Google first" }, { status: 401 });
  const browser = (await req.json().catch(() => null))?.browser;
  if (typeof browser !== "string" || !/^[\w-]{20,60}$/.test(browser)) return NextResponse.json({ error: "No browser given" }, { status: 400 });
  const no = await startHere(access.account, access.tier, browser);
  return NextResponse.json({ ...(await applySummary(access)), no }, { headers: { "Cache-Control": "private, no-store" } });
}
