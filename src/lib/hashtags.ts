// Hashtags in post text: "#fish", "#SWE2027". A tag starts with a letter, runs up to 50 letters, digits or
// underscores, and isn't part of a word or URL fragment (so "a#b" and "page#section" don't count).
export const HASHTAG = /(^|[^\w&/#])#([A-Za-z][A-Za-z0-9_]{0,49})\b/g;

// The tags a post uses, lowercased and without repeats.
export function extractHashtags(text: string): string[] {
  const tags = new Set<string>();
  for (const m of String(text ?? "").matchAll(HASHTAG)) tags.add(m[2].toLowerCase());
  return [...tags];
}

// Counts tags across posts, most used first. `prefix` keeps only tags starting with it.
export function countHashtags(texts: string[], prefix = ""): { tag: string; posts: number }[] {
  const counts = new Map<string, number>();
  const p = prefix.toLowerCase();
  for (const text of texts) {
    for (const tag of extractHashtags(text)) if (tag.startsWith(p)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts]
    .map(([tag, posts]) => ({ tag, posts }))
    .sort((a, b) => b.posts - a.posts || a.tag.localeCompare(b.tag));
}

// The search that lists every post using a tag.
export function hashtagHref(tag: string) {
  return `/feed?q=${encodeURIComponent(`#${tag}`)}`;
}
