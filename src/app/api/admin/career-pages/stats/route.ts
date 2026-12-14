import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { setDiscovery } from "@/lib/career-pages/discovery";
import { setPublishing } from "@/lib/career-pages/jobs";
import { engineStats } from "@/lib/career-pages/stats";

// The career page engine's dashboard numbers.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await engineStats());
}

// Turns publishing new jobs, or finding new companies, on or off: { publishing?: boolean, discovery?: boolean }.
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const pub = body?.publishing;
  const disc = body?.discovery;
  if (typeof pub !== "boolean" && typeof disc !== "boolean") return NextResponse.json({ error: "Send { publishing } or { discovery } as true or false." }, { status: 400 });
  if (typeof pub === "boolean") await setPublishing(pub);
  if (typeof disc === "boolean") await setDiscovery(disc);
  return NextResponse.json(await engineStats());
}
