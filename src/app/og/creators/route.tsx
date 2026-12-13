/* eslint-disable @next/next/no-img-element -- next/og draws plain <img> */
import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { MONETIZATION } from "@/lib/monetization";
import { instrumentSerif, interFonts, logo } from "@/lib/og-assets";

// The link preview for reblet.com (the feed): a poster for the creator program, used in ads and posts on X. 1200×630,
// the size X shows as a large card. The numbers come from the program's own rules, so it never promises more than
// it pays. ?t=0…1 draws one frame of its intro animation (the frames are stitched into the ad video); without it,
// the finished poster.

const YELLOW = "#ffd60a";
const INK = "#0c0c0c";
const { impressions, streak } = MONETIZATION.requirements;

// How far along one part of the animation is, 0…1, eased so it settles softly.
const part = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return 1 - Math.pow(1 - x, 3);
};

// A word that rises into place from below its own line.
function Rise({ p, children, height }: { p: number; children: React.ReactNode; height: number }) {
  return (
    <div style={{ display: "flex", height, overflow: "hidden" }}>
      <div style={{ display: "flex", transform: `translateY(${(1 - p) * height}px)` }}>{children}</div>
    </div>
  );
}

export async function GET(req: NextRequest) {
  const raw = Number(req.nextUrl.searchParams.get("t") ?? "1");
  const t = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 1;
  const [src, inter, serif] = await Promise.all([logo(), interFonts(), instrumentSerif()]);

  // The timeline (fractions of the whole clip; the last stretch holds the finished poster).
  const wipe = part(t, 0, 0.12);
  const top = part(t, 0.08, 0.2);
  const w1 = part(t, 0.12, 0.26);
  const w2 = part(t, 0.17, 0.31);
  const w3 = part(t, 0.24, 0.38);
  const w4 = part(t, 0.29, 0.43);
  const underline = part(t, 0.4, 0.55);
  const rule = part(t, 0.45, 0.62);
  const foot = part(t, 0.52, 0.66);

  // Each line's box is tall enough for the letters that drop below it (p), so the rise never clips them.
  const LINE_H = 196;
  const sans = { fontFamily: "Inter", fontWeight: 900, fontSize: 168, letterSpacing: "-0.065em", lineHeight: `${LINE_H}px` } as const;
  const italic = { fontFamily: "Serif", fontStyle: "italic", fontSize: 196, letterSpacing: "-0.03em", lineHeight: `${LINE_H}px` } as const;

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: INK, fontFamily: "Inter" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${wipe * 100}%`,
            background: YELLOW,
            display: "flex",
          }}
        />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "48px 64px 44px", color: INK }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", opacity: top, transform: `translateY(${(1 - top) * -12}px)` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <img src={src} width={42} height={42} style={{ borderRadius: 10 }} alt="" />
              <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
            </div>
            <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: "0.24em" }}>CREATOR PROGRAM</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: -14 }}>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <Rise p={w1} height={LINE_H}>
                <span style={sans}>Get</span>
              </Rise>
              <div style={{ display: "flex", marginLeft: 28, position: "relative" }}>
                {/* The italic p drops well below the line, so this word fades up instead of rising out of a clip. */}
                <span style={{ ...italic, opacity: w2, transform: `translateY(${(1 - w2) * 40}px)` }}>paid</span>
                <div style={{ position: "absolute", left: 6, bottom: 12, width: underline * 306, height: 8, borderRadius: 999, background: INK }} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", marginTop: -40 }}>
              <Rise p={w3} height={LINE_H}>
                <span style={sans}>to</span>
              </Rise>
              <div style={{ display: "flex", marginLeft: 36 }}>
                <Rise p={w4} height={LINE_H}>
                  <span style={sans}>post.</span>
                </Rise>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", height: 2 }}>
              <div style={{ width: `${rule * 100}%`, height: 2, background: INK }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", opacity: foot }}>
              <span style={{ fontSize: 24, fontWeight: 600 }}>{`${impressions.toLocaleString("en-US")} views + a ${streak}-day streak. Paid on the 1st of every month.`}</span>
              <span style={{ fontSize: 24, fontWeight: 900 }}>reblet.com</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [...inter, ...serif] },
  );
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}
