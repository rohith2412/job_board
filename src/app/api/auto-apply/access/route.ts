import { NextResponse } from "next/server";
import { applyAccess, applySummary } from "@/lib/apply-subscriptions";

// For the extension's box: signed in or not, the plan, and how many it may still send.
export async function GET() {
  return NextResponse.json(await applySummary(await applyAccess()), { headers: { "Cache-Control": "private, no-store" } });
}
