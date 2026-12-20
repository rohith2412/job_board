import { revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { uploadToR2 } from "@/lib/r2";
import { CompanyLogo } from "@/models/CompanyLogo";

export const COMPANY_LOGOS_TAG = "company-logos";
// One company's logo, read by its job pages.
export const companyLogoTag = (company: string) => `company-logo:${company.toLowerCase()}`;

const MIN_SIZE = 96;
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// Reads width from PNG or JPEG headers, so tiny fallback favicons can be rejected.
function imageWidth(buf: Buffer, type: string) {
  if (type.includes("png") && buf.length > 24 && buf.toString("ascii", 1, 4) === "PNG") return buf.readUInt32BE(16);
  if (type.includes("jpeg") || type.includes("jpg")) {
    for (let i = 2; i < buf.length - 9; ) {
      if (buf[i] !== 0xff) return 0;
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xc3) return buf.readUInt16BE(i + 7);
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  return 0;
}

async function tryImage(url: string, minSize = MIN_SIZE, userAgent = BROWSER_UA) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": userAgent }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!res.ok || !/^image\/(png|jpe?g|webp|svg\+xml)$/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    // SVG scales to any size; it's only served from storage and shown through <img>, where scripts never run.
    if (type === "image/svg+xml") return buf.length > 150 && buf.length < 200_000 && buf.toString("utf8", 0, 2000).includes("<svg") ? { buf, type } : null;
    if (buf.length < 300) return null;
    if (type !== "image/webp" && imageWidth(buf, type) < minSize) return null;
    return { buf, type };
  } catch {
    return null;
  }
}

// Icons the homepage declares (<link rel="apple-touch-icon">, sized <link rel="icon">, web manifest), largest first.
async function declaredIcons(domain: string) {
  try {
    const res = await fetch(`https://${domain}`, { headers: { "User-Agent": BROWSER_UA }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const html = (await res.text()).slice(0, 300_000);
    const base = res.url;
    const found: { url: string; size: number }[] = [];
    for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
      const rel = tag.match(/rel=["']([^"']+)["']/i)?.[1].toLowerCase() ?? "";
      const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
      if (!href) continue;
      if (rel === "manifest") {
        try {
          const manifest = await fetch(new URL(href, base), { signal: AbortSignal.timeout(6000) }).then((r) => r.json());
          for (const icon of manifest.icons ?? []) {
            found.push({ url: new URL(icon.src, new URL(href, base)).href, size: parseInt(String(icon.sizes ?? "0"), 10) || 0 });
          }
        } catch {}
        continue;
      }
      if (!/icon/.test(rel) || /mask-icon/.test(rel)) continue;
      const size = parseInt(tag.match(/sizes=["'](\d+)/i)?.[1] ?? (/apple-touch-icon/.test(rel) ? "180" : "0"), 10);
      found.push({ url: new URL(href, base).href, size });
    }
    // Large raster icons first, then SVG (sharp at any size), then small rasters.
    const rank = (f: { url: string; size: number }) => (/\.svg(\?|$)/i.test(f.url) ? 150 : f.size);
    return found.filter((f) => !/\.ico(\?|$)/i.test(f.url)).sort((a, b) => rank(b) - rank(a));
  } catch {
    return [];
  }
}

// Wikimedia asks automated clients to name themselves.
const WIKI_UA = "RebletLogoBot/1.0 (https://www.reblet.com)";
const wikiValues = (claims: Record<string, { mainsnak?: { datavalue?: { value?: unknown } } }[]>, prop: string) =>
  (claims[prop] ?? []).map((c) => c.mainsnak?.datavalue?.value).filter((v): v is string => typeof v === "string");
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
};

// The logo Wikidata keeps for the company: well-known companies and universities whose sites only have tiny icons
// usually have one. A search result only counts when its official website is the company's domain, so a company
// with a common name never gets someone else's logo. Its small icon is preferred over the full wordmark.
async function wikidataLogo(name: string, domain: string) {
  try {
    const get = (params: string) =>
      fetch(`https://www.wikidata.org/w/api.php?format=json&${params}`, { headers: { "User-Agent": WIKI_UA }, signal: AbortSignal.timeout(8000) }).then((r) => r.json());
    const found = await get(`action=wbsearchentities&language=en&type=item&limit=20&search=${encodeURIComponent(name)}`);
    const ids: string[] = (found.search ?? []).map((s: { id: string }) => s.id);
    if (!ids.length) return null;
    const { entities = {} } = await get(`action=wbgetentities&props=claims&ids=${ids.join("|")}`);
    // The domain the company's site redirects to counts too (schneider-electric.com is se.com on Wikidata).
    const moved = await fetch(`https://${domain}`, { method: "HEAD", headers: { "User-Agent": BROWSER_UA }, redirect: "follow", signal: AbortSignal.timeout(8000) })
      .then((r) => hostOf(r.url))
      .catch(() => "");
    const roots = [domain.toLowerCase(), moved].filter(Boolean);
    const ours = (h: string) => roots.some((root) => h === root || h.endsWith(`.${root}`) || root.endsWith(`.${h}`));
    for (const id of ids) {
      const claims = entities[id]?.claims ?? {};
      if (!wikiValues(claims, "P856").map(hostOf).some(ours)) continue;
      const file = [...wikiValues(claims, "P8972"), ...wikiValues(claims, "P154")][0];
      if (!file) continue;
      // Wikimedia renders the file (often SVG) as a 512px-wide PNG.
      return await tryImage(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=512`, MIN_SIZE, WIKI_UA);
    }
  } catch {}
  return null;
}

// A logo the job source already gave us first (fantastic.jobs sends one), then the company's own app icon (sharp,
// square), then icons its homepage declares, then Google's favicon service, then Wikidata.
async function fetchLogo(domain: string, name: string, hint = "") {
  if (/^https:\/\//.test(hint)) {
    const given = await tryImage(hint);
    if (given) return given;
  }
  // Without the company's website, the logo it gave is all there is to try.
  if (!domain) return null;
  const direct = (await tryImage(`https://${domain}/apple-touch-icon.png`)) ?? (await tryImage(`https://www.${domain}/apple-touch-icon.png`));
  if (direct) return direct;
  for (const icon of (await declaredIcons(domain)).slice(0, 4)) {
    const image = await tryImage(icon.url);
    if (image) return image;
  }
  return (
    (await tryImage(`https://www.google.com/s2/favicons?domain=${domain}&sz=256`)) ??
    (await tryImage(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`, 48)) ??
    (await wikidataLogo(name, domain))
  );
}

// Returns the stored logo URL for a company, fetching and saving one to R2 the first time. hint is a logo URL the job
// source gave, tried first.
export async function ensureCompanyLogo(name: string, domain: string, { revalidate = true, hint = "" } = {}) {
  await connectDB();
  const existing = (await CompanyLogo.findOne({ name }).select("logo").lean()) as { logo?: string } | null;
  if (existing?.logo) return existing.logo;
  const image = await fetchLogo(domain, name, hint);
  if (!image) return "";
  const ext = { "image/png": "png", "image/webp": "webp", "image/svg+xml": "svg" }[image.type] ?? "jpg";
  // Stored under the website's domain, or the company's name when the logo came from its job board alone.
  const key = domain.replace(/[^a-z0-9.-]/gi, "") || `name-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  const url = await uploadToR2(`company-logos/${key}.${ext}`, image.buf, image.type);
  await CompanyLogo.updateOne({ name }, { $set: { name, domain, logo: url } }, { upsert: true });
  // That company's job pages pick the logo up; the lists of all jobs only when asked (they refresh hourly anyway).
  try {
    revalidateTag(companyLogoTag(name), "max");
    if (revalidate) revalidateTag(COMPANY_LOGOS_TAG, "max");
  } catch {
    // Outside a request (tests, scripts) there's no cache to refresh.
  }
  return url;
}
