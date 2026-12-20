import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { recentRuns } from "@/lib/career-pages/runs";

// The newest runs of the job search and the jobs each one posted, for the admin panel.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ runs: await recentRuns(30) });
}
