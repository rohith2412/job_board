import { ImageResponse } from "next/og";
import sharp from "sharp";
import { interFonts, logo } from "@/lib/og-assets";

// The link preview for a feed post that has no photo or video (X, LinkedIn, WhatsApp, iMessage): the post's own
// words on a card, with who wrote it, so a shared link shows what the post says instead of a bare URL.

const BG = "#0b100e";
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
      .resize(160, 160, { fit: "cover" })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return null;
  }
}

// 1200×630, the size X shows as a large preview.
export async function postCardImage(post: { text: string; author: { name: string; image?: string | null; team?: boolean } }) {
  const [src, fonts, avatar] = await Promise.all([logo(), interFonts(), avatarPng(post.author.image)]);
  const text = cardText(post.text) || `A post by ${post.author.name}`;
  const size = text.length > 200 ? 36 : text.length > 110 ? 44 : 56;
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
          padding: "56px 72px 52px",
          fontFamily: "Inter",
          color: WHITE,
          background: BG,
          backgroundImage: "radial-gradient(circle at 95% 0%, rgba(74,222,128,0.16), transparent 45%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} width={64} height={64} style={{ borderRadius: 999 }} alt="" />
          ) : (
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 999,
              background: "rgba(74,222,128,0.18)",
              color: GREEN,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            {initial}
          </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 32, fontWeight: 600 }}>{post.author.name}</span>
            {post.author.team && (
              <span style={{ fontSize: 18, fontWeight: 600, color: MUTED, background: "rgba(255,255,255,0.08)", borderRadius: 999, padding: "4px 12px" }}>
                Team
              </span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, alignItems: "center", padding: "28px 0" }}>
          <span style={{ fontSize: size, fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em", whiteSpace: "pre-wrap", maxWidth: 1056 }}>{text}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "2px solid rgba(255,255,255,0.08)", paddingTop: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={40} height={40} style={{ borderRadius: 10 }} alt="" />
            <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
          <span style={{ fontSize: 24, color: MUTED }}>reblet.com</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
