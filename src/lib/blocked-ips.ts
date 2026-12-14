// Addresses refused before any page runs (see src/proxy.ts).
//
// 43.172.x.x and 43.173.x.x: a scraper in Singapore that, from 2026-12-14, opened hundreds of job pages an hour,
// one page per visit from rotating cloud addresses, posing as made-up Chrome versions. It inflated the "online"
// count and copied the listings.
const BLOCKED_PREFIXES = ["43.172.", "43.173."];

// The visitor's address. On Vercel these headers are set by the platform, not the visitor.
export function clientIp(headers: Headers): string {
  return (headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0] || "").trim();
}

export function isBlockedIp(ip: string): boolean {
  return Boolean(ip) && BLOCKED_PREFIXES.some((p) => ip.startsWith(p));
}
