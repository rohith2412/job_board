import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { runDueChecks } from "@/lib/career-pages/scheduler";

export const maxDuration = 300;

// Called hourly: checks the monitored companies that are due and publishes their new jobs.
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runDueChecks());
}
