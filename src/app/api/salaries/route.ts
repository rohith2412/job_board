import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { findPay } from "@/lib/salaries";
import { MAX_SEARCH } from "@/lib/salary-words";

// The salary search: ?q=senior nurse texas. Signed out, it says only how many jobs fit, never what they pay.
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, MAX_SEARCH);
  if (!q) return NextResponse.json({ error: "Type something to search for" }, { status: 400 });
  const [session, { salaries, logos }] = await Promise.all([getServerSession(authOptions), findPay(q)]);
  const { jobs, companies, place, hourly, groups } = salaries;
  const counts = { jobs, companies, place, hourly };
  return NextResponse.json(session?.user ? { ...counts, groups, logos } : counts, { headers: { "Cache-Control": "private, no-store" } });
}
