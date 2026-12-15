// The firewall reports what it blocked to the site's own API, and reads the rules set in the admin panel from it.
// Those two routes only answer requests carrying this key, which is derived from the site's sign-in secret so no
// new setting is needed.
import { createHash, timingSafeEqual } from "node:crypto";

export const KEY_HEADER = "x-firewall-key";

export function firewallKey(): string | null {
  const secret = process.env.NEXTAUTH_SECRET;
  return secret ? createHash("sha256").update(`reblet-firewall:${secret}`).digest("hex") : null;
}

export function hasFirewallKey(headers: Headers): boolean {
  const key = firewallKey();
  const given = headers.get(KEY_HEADER) ?? "";
  return Boolean(key) && given.length === key!.length && timingSafeEqual(Buffer.from(given), Buffer.from(key!));
}

// Reporting and admin rules run on Vercel. Locally they're off unless FIREWALL_REPORT=1 (with the demo database),
// so trying the firewall on a laptop never writes to the live database. FIREWALL_REPORT=0 turns them off on Vercel.
export function reportingEnabled(): boolean {
  const flag = process.env.FIREWALL_REPORT;
  return flag === "1" || (process.env.VERCEL === "1" && flag !== "0");
}
