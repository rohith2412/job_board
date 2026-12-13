import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { addCompany, listCompanies } from "@/lib/career-pages/registry";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// Monitored companies, 50 at a time: ?q= searches name and address, ?status= filters, ?page= pages.
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return unauthorized();
  const p = req.nextUrl.searchParams;
  return NextResponse.json(await listCompanies({ q: p.get("q") ?? "", status: p.get("status") ?? "", page: Number(p.get("page")) || 0 }));
}

// Adds one company: { name, careerPageUrl, website?, priority? }.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return unauthorized();
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Send the company as JSON." }, { status: 400 });
  const result = await addCompany(body);
  return "error" in result ? NextResponse.json({ error: result.error }, { status: result.status }) : NextResponse.json(result, { status: 201 });
}
