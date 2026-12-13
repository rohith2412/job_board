/* eslint-disable @next/next/no-img-element -- next/og draws plain <img> */
import { ImageResponse } from "next/og";
import { MONETIZATION } from "@/lib/monetization";
import { interFonts, logo } from "@/lib/og-assets";

// The link preview for reblet.com (the feed): an announcement of the creator program, used in ads and posts on X.
// 1200×630, the size X shows as a large card. The numbers come from the program's own rules, so it never promises
// more than it pays.

const PAPER = "#ffffff";
const NAVY = "#0a2540";
const SLATE = "#5b6b7f";
const LINE = "#e3e8ee";
const GREEN = "#12a150";
const { impressions, streak } = MONETIZATION.requirements;

const STEPS = [
  { n: "01", title: "Post every day", detail: `A ${streak}-day posting streak` },
  { n: "02", title: "Grow your reach", detail: `${impressions.toLocaleString("en-US")} views in 90 days` },
  { n: "03", title: "Get paid", detail: "On the 1st of every month" },
];

export async function GET() {
  const [src, fonts] = await Promise.all([logo(), interFonts()]);
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "54px 72px 56px", background: PAPER, color: NAVY, fontFamily: "Inter" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src={src} width={40} height={40} style={{ borderRadius: 10 }} alt="" />
            <span style={{ fontSize: 27, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 18px", borderRadius: 999, border: `1.5px solid ${LINE}`, fontSize: 18, fontWeight: 600, color: SLATE }}>
            <div style={{ width: 9, height: 9, borderRadius: 999, background: GREEN }} />
            Creator Program
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <span style={{ fontSize: 96, fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1.02 }}>Get paid for</span>
          <div style={{ display: "flex", alignItems: "center", marginTop: -22 }}>
            <span style={{ fontSize: 96, fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1.02 }}>what you</span>
            <span style={{ fontSize: 96, fontWeight: 600, letterSpacing: "-0.045em", lineHeight: 1.02, color: GREEN, marginLeft: 24 }}>post.</span>
          </div>
        </div>

        <div style={{ display: "flex", borderTop: `1.5px solid ${LINE}`, paddingTop: 30 }}>
          {STEPS.map((s, i) => (
            <div key={s.n} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, paddingLeft: i ? 34 : 0, borderLeft: i ? `1.5px solid ${LINE}` : "none", marginLeft: i ? 34 : 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {i === 2 ? (
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, borderRadius: 999, background: GREEN, color: PAPER, fontSize: 19, fontWeight: 900 }}>$</div>
                ) : (
                  <span style={{ fontSize: 18, fontWeight: 600, color: GREEN, width: 30 }}>{s.n}</span>
                )}
                <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.01em" }}>{s.title}</span>
              </div>
              <span style={{ fontSize: 20, color: SLATE }}>{s.detail}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}
