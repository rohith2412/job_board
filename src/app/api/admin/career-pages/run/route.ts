import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { runDueChecks } from "@/lib/career-pages/scheduler";

export const maxDuration = 60;

// Runs the due checks now, for under a minute: checks start for 20 s and publishing stops at 45 s (the hourly run does the rest).
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await runDueChecks({ budgetMs: 20_000, discoverMs: 0, publishGraceMs: 25_000, publishLimit: 25 }));
}
