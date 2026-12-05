// The website link on a profile. People type "mysite.dev" or a full URL; it's stored as an http(s) URL.
// Returns "" for an empty value and null for something that isn't a usable web address.
export function normalizeLink(value: string): string | null {
  const raw = value.trim();
  if (!raw) return "";
  if (raw.length > 200) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (!url.hostname.includes(".") || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

// How a link is shown: without the scheme, "www." or a trailing slash.
export function displayLink(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
