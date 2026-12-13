/* eslint-disable @next/next/no-img-element -- next/og draws plain <img> */
import { ImageResponse } from "next/og";
import { MONETIZATION } from "@/lib/monetization";
import { interFonts, logo } from "@/lib/og-assets";

// The link preview for reblet.com (the feed): the creator program, for ads and posts on X. 1200×630, the size X shows
// as a large card. The numbers come from the program's own rules, so the card never promises more than it pays.

const BG = "#0a0a0c";
const CARD = "#16161b";
const LINE = "#26262e";
const WHITE = "#f7f7f8";
const MUTED = "#9b9ba5";
const YELLOW = "#facc15";
const PINK = "#f472b6";
const CYAN = "#22d3ee";
const LIME = "#a3e635";
const VIOLET = "#a78bfa";

const { impressions, streak } = MONETIZATION.requirements;

// The posting calendar on the card: 7 weeks, every day posted, in a few shades so it reads as real activity.
const SHADES = [LIME, "#84cc16", "#bef264", LIME, "#65a30d", "#bef264", LIME];

function Requirement({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19 }}>
        <span style={{ color: MUTED }}>{label}</span>
        <span style={{ fontWeight: 600 }}>{value}</span>
      </div>
      <div style={{ display: "flex", height: 12, borderRadius: 999, background: LINE }}>
        <div style={{ width: "100%", height: 12, borderRadius: 999, background: color }} />
      </div>
    </div>
  );
}

function Chip({ text, color }: { text: string; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 999, border: `2px solid ${LINE}`, fontSize: 19, fontWeight: 600 }}>
      <div style={{ width: 10, height: 10, borderRadius: 999, background: color }} />
      {text}
    </div>
  );
}

export async function GET() {
  const [src, fonts] = await Promise.all([logo(), interFonts()]);
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, color: WHITE, fontFamily: "Inter", padding: "52px 56px" }}>
        {/* Left: the offer */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 650, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src={src} width={48} height={48} style={{ borderRadius: 12 }} alt="" />
            <span style={{ fontSize: 32, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
            <span style={{ marginLeft: 8, padding: "6px 14px", borderRadius: 999, background: VIOLET, color: BG, fontSize: 16, fontWeight: 900, letterSpacing: "0.12em" }}>
              CREATOR PROGRAM
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 74, fontWeight: 900, letterSpacing: "-0.05em", lineHeight: 1, whiteSpace: "nowrap", flexShrink: 0 }}>Post daily.</span>
            <div style={{ display: "flex", alignItems: "center", marginTop: 10 }}>
              <span style={{ fontSize: 74, fontWeight: 900, letterSpacing: "-0.05em", lineHeight: 1, whiteSpace: "nowrap", flexShrink: 0, background: YELLOW, color: BG, padding: "2px 18px 10px", borderRadius: 18 }}>
                Get paid
              </span>
              <span style={{ fontSize: 74, fontWeight: 900, letterSpacing: "-0.05em", lineHeight: 1, whiteSpace: "nowrap", flexShrink: 0, marginLeft: 22 }}>monthly.</span>
            </div>
            <span style={{ marginTop: 28, fontSize: 26, lineHeight: 1.4, color: MUTED, maxWidth: 580 }}>
              {`Reach ${impressions.toLocaleString("en-US")} views and a ${streak}-day posting streak. Payouts land on the 1st of every month.`}
            </span>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <Chip text="Paid in as little as 2 months" color={YELLOW} />
            <Chip text="Free to join" color={PINK} />
          </div>
        </div>

        {/* Right: what a creator who qualified sees */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "flex-end", position: "relative" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 22,
              width: 410,
              padding: 30,
              borderRadius: 30,
              background: CARD,
              border: `2px solid ${LINE}`,
              transform: "rotate(2.5deg)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 24, fontWeight: 900 }}>Monetization</span>
              <span style={{ padding: "6px 14px", borderRadius: 999, background: LIME, color: BG, fontSize: 16, fontWeight: 900 }}>ELIGIBLE</span>
            </div>
            <Requirement label="Views" value={`${impressions.toLocaleString("en-US")} / ${impressions.toLocaleString("en-US")}`} color={PINK} />
            <Requirement label="Posting streak" value={`${streak} / ${streak} days`} color={CYAN} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {Array.from({ length: 5 }, (_, row) => (
                <div key={row} style={{ display: "flex", gap: 6 }}>
                  {Array.from({ length: 10 }, (_, col) => (
                    <div key={col} style={{ width: 30, height: 18, borderRadius: 5, background: SHADES[(row * 3 + col) % SHADES.length] }} />
                  ))}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 20px", borderRadius: 18, background: YELLOW, color: BG }}>
              <span style={{ fontSize: 20, fontWeight: 600 }}>Next payout</span>
              <span style={{ fontSize: 22, fontWeight: 900 }}>1st of the month</span>
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              top: 0,
              right: -14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 84,
              height: 84,
              borderRadius: 999,
              background: PINK,
              color: BG,
              fontSize: 46,
              fontWeight: 900,
              transform: "rotate(-12deg)",
            }}
          >
            $
          </div>
          <div
            style={{
              position: "absolute",
              bottom: 4,
              left: 0,
              display: "flex",
              padding: "10px 18px",
              borderRadius: 999,
              background: CYAN,
              color: BG,
              fontSize: 19,
              fontWeight: 900,
              transform: "rotate(-4deg)",
            }}
          >
            +1 day streak
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}
