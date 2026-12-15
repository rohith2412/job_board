import { NextResponse, type NextRequest } from "next/server";
import { hasFirewallKey } from "@/lib/firewall/key";
import { loadRules } from "@/lib/firewall-store";

// The rules set in the admin panel, read by the firewall (src/proxy.ts) about once a minute.
export async function GET(req: NextRequest) {
  if (!hasFirewallKey(req.headers)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await loadRules(), { headers: { "Cache-Control": "no-store" } });
}
