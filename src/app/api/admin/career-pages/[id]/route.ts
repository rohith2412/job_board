import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { removeCompany, updateCompany } from "@/lib/career-pages/registry";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// Edits a company (name, website, careerPageUrl, priority, notes) or pauses and resumes it ({ status }).
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/career-pages/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Send the changes as JSON." }, { status: 400 });
  const result = await updateCompany((await ctx.params).id, body);
  return "error" in result ? NextResponse.json({ error: result.error }, { status: result.status }) : NextResponse.json(result);
}

// Stops monitoring a company and removes it from the registry.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/career-pages/[id]">) {
  if (!(await isAdmin())) return unauthorized();
  return (await removeCompany((await ctx.params).id)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "No such company." }, { status: 404 });
}
