import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { syncFeeds } from "@/lib/job-review";

export const maxDuration = 300;

// No longer on Vercel's schedule: scripts/local-jobs.mjs does this from the Mac. Kept so it can still be run by hand.
// Queues new roles from company job feeds for admin review. ?fantastic_backfill=N also pulls up to
// N Fantastic.jobs roles from the last 7 days, once, when filling the board.
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const backfill = Number(req.nextUrl.searchParams.get("fantastic_backfill")) || undefined;
  return NextResponse.json(await syncFeeds({ fantasticBackfill: backfill }));
}
