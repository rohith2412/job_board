import { NextResponse, type NextRequest } from "next/server";
import { hasFirewallKey } from "@/lib/firewall/key";
import type { Report } from "@/lib/firewall/report";
import { saveReport } from "@/lib/firewall-store";

// The firewall (src/proxy.ts) sends what it blocked here about once a minute; saved for the admin panel.
export async function POST(req: NextRequest) {
  if (!hasFirewallKey(req.headers)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.text();
  if (body.length > 2_000_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  let report: Report;
  try {
    report = JSON.parse(body) as Report;
  } catch {
    return NextResponse.json({ error: "Not JSON" }, { status: 400 });
  }
  return NextResponse.json(await saveReport(report), { headers: { "Cache-Control": "no-store" } });
}
