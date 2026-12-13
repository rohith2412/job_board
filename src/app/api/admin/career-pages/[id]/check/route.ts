import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { checkCompany } from "@/lib/career-pages/check";

// A check waits up to 15 s per try and tries up to 3 times.
export const maxDuration = 60;

// Checks a company's career page now and returns what came back.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/admin/career-pages/[id]/check">) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await checkCompany((await ctx.params).id, { trigger: "manual" });
  return "error" in result ? NextResponse.json({ error: result.error }, { status: result.status }) : NextResponse.json(result);
}
