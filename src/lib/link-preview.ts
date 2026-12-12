// Reads a web page's title, description and image (Open Graph tags) for the preview under a post.
// Only public addresses are fetched: every hop, redirects included, connects to an IP checked here, so a post can't
// make the server read localhost, the private network or cloud metadata.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";

export type LinkPreview = { url: string; site: string; title: string; description: string; image: string };

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 6000;
const MAX_REDIRECTS = 4;

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return !(
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return isPublicIp(v.slice(7));
    return !(v === "::" || v === "::1" || /^(fc|fd|fe[89ab]|ff|64:ff9b|100::|2001:db8)/.test(v));
  }
  return false;
}

// DNS lookup that refuses names pointing anywhere private. Node may ask for one address or all of them.
const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { all: true, family: options.family ?? 0 }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    const list = addresses.filter((a) => isPublicIp(a.address));
    if (!list.length || list.length !== addresses.length) {
      return callback(Object.assign(new Error("Address not allowed"), { code: "EBLOCKED" }), "", 4);
    }
    if ((options as { all?: boolean }).all) return (callback as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, list);
    callback(null, list[0].address, list[0].family);
  });
};

type Page = { status: number; location?: string; type: string; body: string };

function request(url: URL): Promise<Page> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.get(
      url,
      {
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; RebletBot/1.0; +https://reblet.com)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "Accept-Encoding": "gzip, deflate, br",
          "Accept-Language": "en-US,en;q=0.8",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const type = String(res.headers["content-type"] ?? "");
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location: res.headers.location, type, body: "" });
        }
        if (status >= 400 || !/html/i.test(type)) {
          res.resume();
          return resolve({ status, type, body: "" });
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream =
          enc === "gzip" ? res.pipe(zlib.createGunzip()) : enc === "deflate" ? res.pipe(zlib.createInflate()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : res;
        const chunks: Buffer[] = [];
        let size = 0;
        const finish = () => {
          const charset = type.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
          let body: string;
          try {
            body = new TextDecoder(charset).decode(Buffer.concat(chunks));
          } catch {
            body = Buffer.concat(chunks).toString("utf8");
          }
          resolve({ status, type, body });
        };
        stream.on("data", (c: Buffer) => {
          chunks.push(c);
          size += c.length;
          // The tags are in <head>; stop once there's plenty.
          if (size >= MAX_BYTES) {
            req.destroy();
            finish();
          }
        });
        stream.on("end", finish);
        stream.on("error", (e) => (size >= MAX_BYTES ? finish() : reject(e)));
      }
    );
    req.on("timeout", () => req.destroy(new Error("Timed out")));
    req.on("error", reject);
  });
}

function allowedUrl(raw: string, base?: URL): URL | null {
  try {
    const u = new URL(raw, base);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.port && u.port !== "80" && u.port !== "443") return null;
    if (u.username || u.password) return null;
    if (net.isIP(u.hostname.replace(/^\[|\]$/g, "")) && !isPublicIp(u.hostname.replace(/^\[|\]$/g, ""))) return null;
    return u;
  } catch {
    return null;
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
function decode(s: string) {
  return s
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

export function parsePreview(html: string, pageUrl: URL): LinkPreview | null {
  const head = html.slice(0, MAX_BYTES);
  const meta = new Map<string, string>();
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs = new Map<string, string>();
    for (const a of tag.matchAll(/([a-zA-Z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) attrs.set(a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? "");
    const key = (attrs.get("property") || attrs.get("name") || "").toLowerCase();
    const content = attrs.get("content");
    if (key && content && !meta.has(key)) meta.set(key, decode(content));
  }
  const titleTag = head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const title = meta.get("og:title") || meta.get("twitter:title") || (titleTag ? decode(titleTag) : "");
  if (!title) return null;
  const description = meta.get("og:description") || meta.get("twitter:description") || meta.get("description") || "";
  const rawImage = meta.get("og:image:secure_url") || meta.get("og:image") || meta.get("twitter:image") || meta.get("twitter:image:src") || "";
  const image = rawImage ? allowedUrl(rawImage, pageUrl) : null;
  return {
    url: pageUrl.toString(),
    site: (meta.get("og:site_name") || pageUrl.hostname.replace(/^www\./, "")).slice(0, 80),
    title: title.slice(0, 200),
    description: description.slice(0, 300),
    // Shown straight from the site, so only https (no mixed content).
    image: image && image.protocol === "https:" && image.toString().length <= 1000 ? image.toString() : "",
  };
}

// The preview for a link, or null if the page can't be read or has no title.
export async function fetchLinkPreview(link: string): Promise<LinkPreview | null> {
  let url = allowedUrl(link);
  for (let hop = 0; url && hop <= MAX_REDIRECTS; hop++) {
    let page: Page;
    try {
      page = await request(url);
    } catch {
      return null;
    }
    if (page.location) {
      url = allowedUrl(page.location, url);
      continue;
    }
    return page.body ? parsePreview(page.body, url) : null;
  }
  return null;
}
