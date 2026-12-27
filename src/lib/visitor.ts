// Who is visiting and from where, whether they reach Vercel directly or through Cloudflare.
//
// Directly, Vercel sets these headers itself. With Cloudflare in front, Vercel sees Cloudflare's address and location
// instead, and the visitor's own are in Cloudflare's headers. Anyone can send those headers, so they only count when
// the request came from one of Cloudflare's addresses.
import { inRange, parseIp, parseRange, type Range } from "./firewall/ip";

// https://www.cloudflare.com/ips/ (read 2026-12-27; they rarely change).
const CLOUDFLARE = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
  "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
  "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
  "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29",
  "2c0f:f248::/32",
].map(parseRange) as Range[];

// The address that connected to Vercel: the visitor's, or Cloudflare's.
const connectingIp = (h: Headers) => (h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "").trim();

// The visitor's address as Cloudflare gives it, or null if the request didn't come through Cloudflare.
function cloudflareVisitor(h: Headers): string | null {
  const given = h.get("cf-connecting-ip")?.trim();
  if (!given || !parseIp(given)) return null;
  const from = parseIp(connectingIp(h));
  return from && CLOUDFLARE.some((r) => inRange(from, r)) ? given : null;
}

export function clientIp(h: Headers): string {
  return cloudflareVisitor(h) ?? connectingIp(h);
}

// Vercel percent-encodes city names; Cloudflare sends UTF-8, which arrives with each byte as its own character.
function readable(value: string | null): string {
  if (!value) return "";
  try {
    if (value.includes("%")) return decodeURIComponent(value);
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(value, (c) => c.charCodeAt(0)));
  } catch {
    return value;
  }
}

// Two-letter country, region code and city; "" for what isn't known. Cloudflare sends the region and city only with
// its "Add visitor location headers" setting on (a Managed Transform).
export function visitorPlace(h: Headers): { country: string; region: string; city: string } {
  if (cloudflareVisitor(h)) {
    const country = (h.get("cf-ipcountry") ?? "").toUpperCase();
    // XX is unknown, and T1 is the Tor network.
    const known = /^[A-Z]{2}$/.test(country) && country !== "XX";
    return { country: known ? country : "", region: h.get("cf-region-code") ?? "", city: readable(h.get("cf-ipcity")) };
  }
  return {
    country: h.get("x-vercel-ip-country") ?? "",
    region: h.get("x-vercel-ip-country-region") ?? "",
    city: readable(h.get("x-vercel-ip-city")),
  };
}
