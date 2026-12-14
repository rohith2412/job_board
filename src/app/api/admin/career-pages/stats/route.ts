import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { setPublishing } from "@/lib/career-pages/jobs";
import { engineStats } from "@/lib/career-pages/stats";

// The career page engine's dashboard numbers.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await engineStats());
}

// Turns publishing new jobs on or off: { publishing: boolean }.
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (typeof body?.publishing !== "boolean") return NextResponse.json({ error: "Send { publishing: true | false }." }, { status: 400 });
  await setPublishing(body.publishing);
  return NextResponse.json(await engineStats());
}
