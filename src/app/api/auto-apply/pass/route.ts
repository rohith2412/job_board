import { NextResponse } from "next/server";
import { applyAccess, givePass } from "@/lib/apply-subscriptions";

// The extension asks this before it sends each application, so the plan and the limits are checked here, not there.
export async function POST(req: Request) {
  const { account, tier } = await applyAccess();
  if (!account) return NextResponse.json({ no: "signin" }, { status: 401 });
  const { browser, host } = (await req.json().catch(() => null)) ?? {};
  if (typeof browser !== "string" || typeof host !== "string" || host.length > 200 || !/^[a-z0-9.-]+$/.test(host)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  return NextResponse.json(await givePass(account, tier, browser, host), { headers: { "Cache-Control": "private, no-store" } });
}
