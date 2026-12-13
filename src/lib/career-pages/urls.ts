// Career page addresses as the registry stores them: one spelling per page, so the same page can't be added twice.

// Query parameters that only say where a visitor came from.
const TRACKING_PARAM = /^(utm_[a-z0-9_]+|gh_src|gclid|fbclid|mc_cid|mc_eid|ref|referrer|lever-source|lever-origin)$/i;

// Hosts that aren't a company's public website: this machine, private networks and reserved names.
const RESERVED_SUFFIX = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|example)$/i;

export function isPublicHostname(host: string) {
  const h = host.toLowerCase().replace(/\.$/, "");
  if (!h.includes(".")) return false;
  if (RESERVED_SUFFIX.test(h)) return false;
  // IP addresses (v4 or v6) instead of a name.
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":") || h.startsWith("[")) return false;
  const tld = h.split(".").pop() ?? "";
  return /^[a-z]{2,}$/.test(tld) || /^xn--[a-z0-9-]+$/.test(tld);
}

// A page's address in one spelling: https assumed when left out, lowercase host, no fragment, no tracking
// parameters, sorted query and no trailing slash. Null when it isn't a public web page.
export function normalizeUrl(input: string): string | null {
  let raw = (input ?? "").trim();
  if (!raw) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = `https://${raw.replace(/^\/+/, "")}`;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (!isPublicHostname(url.hostname)) return null;
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  const out = url.toString();
  return url.pathname === "/" && !url.search ? out.replace(/\/$/, "") : out;
}

// The host without "www.", e.g. "stripe.com" for https://www.stripe.com/jobs.
export function domainOf(url: string) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}
