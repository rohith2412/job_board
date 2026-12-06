// YouTube links in posts: the first one is shown as a video player under the post.

export type YouTubeVideo = { id: string; url: string; start: number; short: boolean };

const ID = /^[A-Za-z0-9_-]{11}$/;
const URL_RE = /https?:\/\/[^\s]+/g;

// "90", "90s", "1m30s", "1h2m3s" → seconds.
function seconds(t: string | null) {
  if (!t) return 0;
  if (/^\d+s?$/.test(t)) return parseInt(t, 10);
  const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

// youtube.com/watch?v=…, youtu.be/…, /shorts/…, /embed/…, /live/…, m. and music. subdomains, youtube-nocookie.com.
export function parseYouTube(raw: string): YouTubeVideo | null {
  let u: URL;
  try {
    u = new URL(raw.replace(/[).,!?'"]+$/, ""));
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  let short = false;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [kind, value] = u.pathname.split("/").filter(Boolean);
    if (kind === "watch") id = u.searchParams.get("v");
    else if (kind === "shorts" || kind === "embed" || kind === "live" || kind === "v") {
      id = value ?? null;
      short = kind === "shorts";
    }
  }
  if (!id || !ID.test(id)) return null;
  return { id, url: `https://www.youtube.com/watch?v=${id}`, start: seconds(u.searchParams.get("t") ?? u.searchParams.get("start")), short };
}

// The first YouTube link in a post, with `raw` as it appears in the text.
export function firstYouTubeVideo(text: string): (YouTubeVideo & { raw: string }) | null {
  for (const m of text.matchAll(URL_RE)) {
    const video = parseYouTube(m[0]);
    if (video) return { ...video, raw: m[0] };
  }
  return null;
}

export const youtubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}`;

// Post text without the link of the video it shows, since the player already stands for it.
export function withoutVideoLink(text: string, raw: string) {
  return text
    .replace(raw, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
