/* eslint-disable @next/next/no-img-element -- next/og draws plain <img> */
import { ImageResponse } from "next/og";
import { MONETIZATION } from "@/lib/monetization";
import { instrumentSerif, interFonts, logo } from "@/lib/og-assets";

// The link preview for reblet.com (the feed): a poster for the creator program, used in ads and posts on X. 1200×630,
// the size X shows as a large card. The numbers come from the program's own rules, so it never promises more than
// it pays.

const YELLOW = "#ffd60a";
const INK = "#0c0c0c";
const { impressions, streak } = MONETIZATION.requirements;

// Each line's box is tall enough for the letters that drop below it (p).
const LINE_H = 196;
const sans = { fontFamily: "Inter", fontWeight: 900, fontSize: 168, letterSpacing: "-0.065em", lineHeight: `${LINE_H}px` } as const;
const italic = { fontFamily: "Serif", fontStyle: "italic", fontSize: 196, letterSpacing: "-0.03em", lineHeight: `${LINE_H}px` } as const;

export async function GET() {
  const [src, inter, serif] = await Promise.all([logo(), interFonts(), instrumentSerif()]);
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 64px 44px", background: YELLOW, color: INK, fontFamily: "Inter" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src={src} width={42} height={42} style={{ borderRadius: 10 }} alt="" />
            <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
          <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: "0.24em" }}>CREATOR PROGRAM</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: -14 }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <span style={sans}>Get</span>
              <div style={{ display: "flex", marginLeft: 28, position: "relative" }}>
                <span style={italic}>paid</span>
                <div style={{ position: "absolute", left: 6, bottom: 12, width: 306, height: 8, borderRadius: 999, background: INK }} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", marginTop: -40 }}>
              <span style={sans}>to</span>
              <span style={{ ...sans, marginLeft: 36 }}>post.</span>
            </div>
          </div>

          {/* A coin: the dollar sign in the headline's serif, yellow on ink. */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 300,
              height: 300,
              marginRight: 18,
              borderRadius: 999,
              background: INK,
              transform: "rotate(-10deg)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 262, height: 262, borderRadius: 999, border: `3px solid ${YELLOW}` }}>
              <span style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 230, lineHeight: 1, color: YELLOW, marginTop: 20 }}>$</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", height: 2, background: INK }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 24, fontWeight: 600 }}>{`${impressions.toLocaleString("en-US")} views + a ${streak}-day streak. Paid on the 1st of every month.`}</span>
            <span style={{ fontSize: 24, fontWeight: 900 }}>reblet.com</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [...inter, ...serif] },
  );
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}
