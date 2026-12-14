import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { feedCompaniesCsv } from "@/lib/career-pages/registry";

// The daily-feed companies as an import file, for the CSV preview.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ csv: feedCompaniesCsv() });
}
