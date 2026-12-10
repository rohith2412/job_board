import { ImageResponse } from "next/og";
import { interFonts, logo } from "@/lib/og-assets";

// The picture for a short "about Reblet" post: the headline, big, on the same dark card as the user count, with team
// which part of Reblet it's about. The accent colour changes with the part, so posts in a row don't look the same.

const BG = "#0b100e";
const WHITE = "#f4f7f5";
const MUTED = "#8a9a92";

const PARTS: Record<string, { label: string; accent: string }> = {
  notes: { label: "REBLET NOTES", accent: "#facc15" },
  feed: { label: "REBLET COMMUNITY", accent: "#38bdf8" },
  rank: { label: "REBLET RANK", accent: "#f472b6" },
  jobs: { label: "REBLET JOBS", accent: "#a78bfa" },
  "": { label: "REBLET", accent: "#4ade80" },
};

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

// 1920×1080 (16:9).
export async function aboutImage(post: { headline: string; path: string }) {
  const [src, fonts] = await Promise.all([logo(), interFonts()]);
  const part = PARTS[post.path.split("/")[1] ?? ""] ?? PARTS[""];
  const url = `reblet.com${post.path}`;
  const size = post.headline.length > 30 ? 120 : 140;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "84px 110px 80px",
          fontFamily: "Inter",
          color: WHITE,
          background: BG,
          backgroundImage: `radial-gradient(circle at 92% 8%, ${rgba(part.accent, 0.22)}, transparent 42%), radial-gradient(circle at 0% 100%, ${rgba(part.accent, 0.08)}, transparent 40%)`,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={56} height={56} style={{ borderRadius: 14 }} alt="" />
            <span style={{ fontSize: 40, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
          <span style={{ fontSize: 24, fontWeight: 600, color: part.accent, letterSpacing: "0.2em" }}>{part.label}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <div style={{ width: 120, height: 12, borderRadius: 999, background: part.accent }} />
          <span style={{ fontSize: size, fontWeight: 900, letterSpacing: "-0.045em", lineHeight: 1.02, maxWidth: 1600 }}>{post.headline}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "2px solid rgba(255,255,255,0.08)", paddingTop: 30 }}>
          <span style={{ fontSize: 30, color: MUTED }}>For students and freshers in tech</span>
          <span style={{ fontSize: 30, fontWeight: 600 }}>{url}</span>
        </div>
      </div>
    ),
    { width: 1920, height: 1080, fonts },
  );
}
