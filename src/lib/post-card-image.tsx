import { ImageResponse } from "next/og";
import sharp from "sharp";
import { interFonts, logo } from "@/lib/og-assets";

// The link preview for a feed post that has no photo or video (X, LinkedIn, WhatsApp, iMessage): the post's own
// words on a card, with who wrote it, so a shared link shows what the post says instead of a bare URL. TeamPill

const BG = "#000000";
const WHITE = "#f4f7f5";
const MUTED = "#8a9a92";
const GREEN = "#4ade80";

const URL_RE = /https?:\/\/\S+/g;

// The text as it reads in the feed, without links or markdown, and short enough to fit the card.
function cardText(text: string) {
  const lines = text
    .replace(URL_RE, "")
    .replace(/\*\*|__|`+/g, "")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  let out = lines.join("\n");
  if (out.length > 300) {
    const cut = out.slice(0, 299);
    const space = cut.lastIndexOf(" ");
    out = `${(space > 200 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
  }
  return out;
}

// The author's profile photo as a round-ready PNG data URL: photos are stored as WebP, which the image renderer
// can't read. Null when there's no photo or it can't be fetched, and the card shows the initial instead.
async function avatarPng(url: string | null | undefined) {
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const png = await sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: 50_000_000 })
      .resize(288, 288, { fit: "cover" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

// The author's name, beside their photo at the top of the card.
function AuthorName({ name }: { name: string }) {
  return <span style={{ fontSize: 54, fontWeight: 700, letterSpacing: "-0.02em" }}>{name}</span>;
}

// The grey pill beside the name on posts from Team accounts (run by Reblet), matching AuthorBadge on the site.
function TeamPill() {
  return (
    <span style={{ fontSize: 26, fontWeight: 600, color: MUTED, background: "rgba(255,255,255,0.08)", borderRadius: 999, padding: "6px 16px" }}>
      Team
    </span>
  );
}

// The post's photo (or video thumbnail) as a JPEG data URL fitted inside box (in card pixels, drawn at 2x for
// sharpness), never cropped. Null when it can't be fetched, and the card shows only the words.
async function photoJpeg(url: string | null | undefined, box: { width: number; height: number }) {
  if (!url || !/^https:\/\//.test(url)) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const { data, info } = await sharp(Buffer.from(await res.arrayBuffer()), { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(box.width * 2, box.height * 2, { fit: "inside" })
      .jpeg({ quality: 85 })
      .toBuffer({ resolveWithObject: true });
    return { src: `data:image/jpeg;base64,${data.toString("base64")}`, width: Math.round(info.width / 2), height: Math.round(info.height / 2) };
  } catch {
    return null;
  }
}

// 1200×630, the size X shows as a large preview. Every shared post gets this card, so links look the same on X
// whether the post has a photo or not: the author on top, the words, and the photo (whole) beside them.
export async function postCardImage(post: { text: string; author: { name: string; image?: string | null; team?: boolean } }, photoUrl?: string | null) {
  const words = cardText(post.text);
  // With words, the photo sits on the right and may run lower: X's title strip only covers the bottom left.
  const box = words ? { width: 460, height: 370 } : { width: 1056, height: 308 };
  const [src, fonts, avatar, photo] = await Promise.all([logo(), interFonts(), avatarPng(post.author.image), photoJpeg(photoUrl, box)]);
  const text = words || (photo ? "" : `A post by ${post.author.name}`);
  const short = photo ? (text.length > 140 ? 32 : text.length > 70 ? 38 : 48) : text.length > 200 ? 34 : text.length > 110 ? 44 : 60;
  const shown = photo && text.length > 200 ? `${text.slice(0, 199).replace(/\s+\S*$/, "")}…` : text;
  const initial = (post.author.name.trim()[0] ?? "R").toUpperCase();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          // X lays the post title over the bottom-left of the card, so the bottom is left empty.
          padding: photo && text ? "48px 72px 48px" : "48px 72px 110px",
          fontFamily: "Inter",
          color: WHITE,
          background: BG,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} width={144} height={144} style={{ borderRadius: 999 }} alt="" />
          ) : (
          <div
            style={{
              width: 144,
              height: 144,
              borderRadius: 999,
              background: "rgba(74,222,128,0.18)",
              color: GREEN,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 64,
              fontWeight: 900,
            }}
          >
            {initial}
          </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <AuthorName name={post.author.name} />
            {post.author.team && (
              <span style={{ fontSize: 18, fontWeight: 600, color: MUTED, background: "rgba(255,255,255,0.08)", borderRadius: 999, padding: "4px 12px" }}>
                Team
              </span>
            )}
          </div>
        </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* eslint-disable-next-line @next/next/no-img-element  */}
            <img src={src} width={56} height={56} style={{ borderRadius: 14 }} alt="" />
            <span style={{ fontSize: 38, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: photo && !text ? "center" : "flex-start", justifyContent: photo && !text ? "center" : "space-between", gap: 44, paddingTop: 20 }}>
          {text && (
            <span
              style={{
                display: "flex",
                alignSelf: photo ? "flex-start" : "center",
                flex: 1,
                fontSize: short,
                fontWeight: 600,
                lineHeight: 1.3,
                letterSpacing: "-0.02em",
                whiteSpace: "pre-wrap",
                // Kept clear of X's title strip along the bottom left.
                paddingBottom: photo ? 62 : 0,
              }}
            >
              {shown}
            </span>
          )}
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.src} width={photo.width} height={photo.height} style={{ borderRadius: 20, border: "2px solid rgba(255,255,255,0.1)" }} alt="" />
          )}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
