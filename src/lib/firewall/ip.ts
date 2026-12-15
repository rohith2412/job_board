// IP addresses as numbers, so the firewall can tell whether an address is inside a published range (such as
// Google's crawler list) and group neighbouring addresses that a scraper rotates through.

export type Ip = { v: 4 | 6; n: bigint };
export type Range = { v: 4 | 6; base: bigint; bits: number };

function parseV4(s: string): bigint | null {
  const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  let n = BigInt(0);
  for (const part of m.slice(1)) {
    const x = Number(part);
    if (x > 255) return null;
    n = (n << BigInt(8)) | BigInt(x);
  }
  return n;
}

function parseV6(s: string): bigint | null {
  // An IPv4 address at the end ("::ffff:1.2.3.4") counts as the last two groups.
  const tail = s.slice(s.lastIndexOf(":") + 1);
  if (tail.includes(".")) {
    const v4 = parseV4(tail);
    if (v4 === null) return null;
    s = `${s.slice(0, s.lastIndexOf(":") + 1)}${(v4 >> BigInt(16)).toString(16)}:${(v4 & BigInt(0xffff)).toString(16)}`;
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  let n = BigInt(0);
  for (const g of [...left, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...right]) {
    if (!/^[0-9a-f]{1,4}$/i.test(g)) return null;
    n = (n << BigInt(16)) | BigInt(parseInt(g, 16));
  }
  return n;
}

// Null for anything that isn't an address.
export function parseIp(raw: string): Ip | null {
  const s = raw.trim().replace(/^\[|\]$/g, "").split("%")[0];
  const v4 = parseV4(s);
  if (v4 !== null) return { v: 4, n: v4 };
  if (!s.includes(":")) return null;
  const v6 = parseV6(s);
  if (v6 === null) return null;
  // An IPv4 address written as IPv6 ("::ffff:1.2.3.4") is that IPv4 address.
  if (v6 >> BigInt(32) === BigInt(0xffff)) return { v: 4, n: v6 & BigInt(0xffffffff) };
  return { v: 6, n: v6 };
}

// "66.249.64.0/27" or "2001:4860:4801:10::/64"; null if malformed.
export function parseRange(cidr: string): Range | null {
  const [addr, len] = cidr.split("/");
  const ip = parseIp(addr ?? "");
  if (!ip) return null;
  const size = ip.v === 4 ? 32 : 128;
  const bits = len === undefined ? size : Number(len);
  if (!Number.isInteger(bits) || bits < 0 || bits > size) return null;
  return { v: ip.v, base: ip.n, bits };
}

export function inRange(ip: Ip, range: Range): boolean {
  if (ip.v !== range.v) return false;
  const shift = BigInt((ip.v === 4 ? 32 : 128) - range.bits);
  return ip.n >> shift === range.base >> shift;
}

// The neighbourhood an address belongs to: its /24 (IPv4) or /64 (IPv6, usually one customer). Scrapers that
// rotate addresses mostly stay inside one, so limits are counted per neighbourhood.
export function neighbourhood(raw: string): string {
  const ip = parseIp(raw);
  if (!ip) return raw.trim();
  return ip.v === 4 ? `v4:${(ip.n >> BigInt(8)).toString(16)}` : `v6:${(ip.n >> BigInt(64)).toString(16)}`;
}
