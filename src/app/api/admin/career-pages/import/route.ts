import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { importCompanies } from "@/lib/career-pages/registry";

export const maxDuration = 60;

// A CSV is about 100 bytes a company, so 2 MB leaves room for the 5,000-row limit.
const MAX_BYTES = 2_000_000;

// Imports companies from a CSV: { csv, dryRun }. dryRun reports what would be added and skipped without saving.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const csv = typeof body?.csv === "string" ? body.csv : "";
  if (!csv.trim()) return NextResponse.json({ error: "Choose a CSV file first." }, { status: 400 });
  if (csv.length > MAX_BYTES) return NextResponse.json({ error: "That file is larger than 2 MB." }, { status: 413 });
  const result = await importCompanies(csv, { dryRun: body?.dryRun !== false });
  return NextResponse.json(result, { status: result.error ? 400 : 200 });
}
