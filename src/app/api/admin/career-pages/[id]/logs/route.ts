import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { recentLogs } from "@/lib/career-pages/check";

// A company's last 20 checks, newest first.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/career-pages/[id]/logs">) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const logs = await recentLogs((await ctx.params).id);
  return logs ? NextResponse.json({ logs }) : NextResponse.json({ error: "No such company." }, { status: 404 });
}
