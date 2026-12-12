// Links in post text: full URLs, www. addresses and bare domains such as reblet.com. Client-safe.
import { parseYouTube } from "@/lib/youtube";

// Common endings only, so "Node.js", "script.sh" or "e.g." stay plain text.
const TLDS = "com|org|net|io|dev|ai|app|co|edu|gov|us|uk|ca|xyz|tech|gg|info";

// Not preceded by @ (emails) or a letter, dot or slash (the middle of another word or path).
export const LINK_RE = new RegExp(
  String.raw`(?<![@\w./-])((?:https?:\/\/|www\.)[^\s<>"]+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:${TLDS})(?![\w-])(?:[/?#][^\s<>"]*)?)`,
  "gi"
);

// Drops punctuation that ends the sentence rather than the link: "see reblet.com." or "(reblet.com)".
export function trimLink(raw: string) {
  let s = raw.replace(/[.,!?;:'"*]+$/, "");
  while (s.endsWith(")") && (s.match(/\(/g)?.length ?? 0) < (s.match(/\)/g)?.length ?? 0)) s = s.slice(0, -1).replace(/[.,!?;:'"*]+$/, "");
  return s;
}

export const linkHref = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

// The text split into plain parts and links (trimmed, with the href to open).
export function splitLinks(text: string): ({ text: string } | { link: string; href: string })[] {
  const out: ({ text: string } | { link: string; href: string })[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const link = trimLink(m[1]);
    if (!link.includes(".")) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ link, href: linkHref(link) });
    last = m.index + link.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

// The link a post previews: its first one that isn't a YouTube video (those get a player instead).
export function firstPreviewLink(text: string): string | null {
  for (const part of splitLinks(text)) {
    if ("href" in part && !parseYouTube(part.href)) return part.href;
  }
  return null;
}
