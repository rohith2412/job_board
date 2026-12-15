import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { clientIp } from "@/lib/blocked-ips";
import { firewallMode } from "@/lib/firewall";
import { reportingEnabled } from "@/lib/firewall/key";
import { changeRules, firewallSummary, loadRules, type RuleChange } from "@/lib/firewall-store";

const RANGES = new Set([1, 7, 30]);
const ACTIONS = new Set(["block", "unblock", "allow", "unallow", "blockCountry", "unblockCountry"]);

// The admin panel's Firewall tab: what was blocked, and the rules.
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const requested = Number(req.nextUrl.searchParams.get("range"));
  const range = RANGES.has(requested) ? requested : 7;
  const [summary, rules] = await Promise.all([firewallSummary(range), loadRules()]);
  return NextResponse.json(
    {
      ...summary,
      rules,
      mode: firewallMode(),
      saving: reportingEnabled(),
      // So the admin can put their own address on the always-allow list.
      you: { ip: clientIp(req.headers), country: req.headers.get("x-vercel-ip-country") ?? "" },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// One rule change: block or unblock an address or country, or always allow an address.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Partial<RuleChange> | null;
  if (!body || !ACTIONS.has(String(body.action)) || typeof body.value !== "string") {
    return NextResponse.json({ error: "Unknown change" }, { status: 400 });
  }
  const result = await changeRules(body as RuleChange);
  if ("error" in result) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ rules: result }, { headers: { "Cache-Control": "no-store" } });
}
