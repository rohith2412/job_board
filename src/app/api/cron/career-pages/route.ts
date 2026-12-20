import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { runDueChecks } from "@/lib/career-pages/scheduler";

export const maxDuration = 300;

// No longer on Vercel's schedule: scripts/local-jobs.mjs does this from the Mac. Kept so it can still be run by hand.
// Checks the monitored companies that are due and publishes their new jobs. Looking for new companies
// to monitor takes a fixed ~50 seconds, so it runs only every sixth hour (00, 06, 12, 18 UTC).
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const discover = new Date().getUTCHours() % 6 === 0;
  return NextResponse.json(await runDueChecks(discover ? {} : { discoverMs: 0 }));
}
