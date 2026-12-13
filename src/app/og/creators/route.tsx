/* eslint-disable @next/next/no-img-element -- next/og draws plain <img> */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { MONETIZATION } from "@/lib/monetization";
import { googleFont, instrumentSerif, interFonts, logo } from "@/lib/og-assets";

// The link preview for reblet.com (the feed): the creator program, for ads and posts on X. 1200×630, the size X shows
// as a large card. Reblet's own avatar characters stand in for creators, and the post on the right is "You", so
// nothing on it pretends to be a real person. The numbers come from the program's own rules.

const PAPER = "#fbfaf6";
const NAVY = "#0b1b33";
const SLATE = "#5d6b7e";
const LINE = "#e6e3da";
const GREEN = "#16a34a";
const ORANGE = "#f97316";
const { impressions, streak } = MONETIZATION.requirements;
const views = impressions.toLocaleString("en-US");

const AVATARS = ["01-green-smile", "04-pink-spiky", "05-cyan-teardrop", "10-indigo-triangle", "11-gold-heart", "09-coral-flower", "14-blue-tongue", "07-teal-antenna"];

async function avatar(name: string) {
  const svg = await readFile(path.join(process.cwd(), "public", "avatars", `avatar-${name}.svg`));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}

const Icon = ({ d, color = SLATE, fill = "none" }: { d: string; color?: string; fill?: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export async function GET() {
  const [src, inter, serif, display, faces] = await Promise.all([
    logo(),
    interFonts(),
    instrumentSerif(),
    googleFont("Bricolage Grotesque", 800),
    Promise.all(AVATARS.map(avatar)),
  ]);
  const [you, ...crowd] = faces;

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: PAPER, color: NAVY, fontFamily: "Inter", position: "relative" }}>
        {/* Left: the offer */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 620, flexShrink: 0, padding: "54px 0 52px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <img src={src} width={40} height={40} style={{ borderRadius: 10 }} alt="" />
            <span style={{ fontSize: 27, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
            <span style={{ marginLeft: 6, fontSize: 15, fontWeight: 600, letterSpacing: "0.16em", color: GREEN, padding: "6px 12px", borderRadius: 999, background: "#dcfce7" }}>CREATOR PROGRAM</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontFamily: "Display", fontSize: 80, lineHeight: 1, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>Get paid for</span>
            <div style={{ display: "flex", alignItems: "baseline" }}>
              <span style={{ fontFamily: "Display", fontSize: 80, lineHeight: 1, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>what you</span>
              <span style={{ fontFamily: "Serif", fontStyle: "italic", fontSize: 96, lineHeight: 1, color: GREEN, marginLeft: 18, whiteSpace: "nowrap" }}>post.</span>
            </div>
            <span style={{ marginTop: 22, fontSize: 23, lineHeight: 1.45, color: SLATE, maxWidth: 500 }}>
              {`Post ${streak} days in a row, reach ${views} views, and get paid on the 1st of every month.`}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex" }}>
              {crowd.slice(0, 6).map((face, i) => (
                <div key={i} style={{ display: "flex", width: 50, height: 50, marginLeft: i ? -14 : 0, borderRadius: 999, background: "#fff", border: `3px solid ${PAPER}`, boxShadow: "0 2px 6px rgba(11,27,51,0.12)" }}>
                  <img src={face} width={44} height={44} alt="" />
                </div>
              ))}
            </div>
            <span style={{ fontSize: 19, fontWeight: 600, whiteSpace: "nowrap" }}>Free to join. No follower minimum.</span>
          </div>
        </div>

        {/* Right: your post, monetized */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", position: "relative" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 430,
              padding: "24px 26px 20px",
              borderRadius: 26,
              background: "#fff",
              border: `1.5px solid ${LINE}`,
              boxShadow: "0 24px 60px rgba(11,27,51,0.14)",
              transform: "rotate(-2.5deg)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", width: 52, height: 52, borderRadius: 999, background: "#f0fdf4" }}>
                <img src={you} width={52} height={52} alt="" />
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: 21, fontWeight: 900 }}>You</span>
                <span style={{ fontSize: 16, color: SLATE }}>Day 50 · just now</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto", padding: "7px 12px", borderRadius: 999, background: "#fff7ed", color: ORANGE, fontSize: 16, fontWeight: 900 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill={ORANGE}>
                  <path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" />
                </svg>
                {`${streak}-day streak`}
              </div>
            </div>
            <span style={{ marginTop: 16, fontSize: 22, lineHeight: 1.4 }}>Shipped my first side project today. Fifty days of posting every single day, done.</span>
            <div style={{ display: "flex", marginTop: 16, height: 120, borderRadius: 16, background: "#eef2ff", alignItems: "center", justifyContent: "center", gap: 18 }}>
              {crowd.slice(2, 6).map((face, i) => (
                <img key={i} src={face} width={64} height={64} style={{ transform: `rotate(${(i - 1.5) * 9}deg)` }} alt="" />
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 16, fontSize: 17, color: SLATE }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Icon d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" color="#ec4899" fill="#ec4899" />
                <span>Like</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Icon d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.8A8.4 8.4 0 1 1 21 11.5z" />
                <span>Comment</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto", color: NAVY, fontWeight: 600 }}>
                <Icon d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" color={NAVY} />
                <span>{`${views} views`}</span>
              </div>
            </div>
          </div>

          {/* The moment it pays: a notice on top of the post */}
          <div
            style={{
              position: "absolute",
              right: 46,
              bottom: 48,
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "14px 20px 14px 14px",
              borderRadius: 20,
              background: NAVY,
              color: "#fff",
              boxShadow: "0 16px 40px rgba(11,27,51,0.28)",
              transform: "rotate(2deg)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 40, height: 40, borderRadius: 999, background: GREEN, fontSize: 24, fontWeight: 900 }}>$</div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 19, fontWeight: 900 }}>Monetization unlocked</span>
              <span style={{ fontSize: 15, color: "#b6c2d3" }}>First payout on the 1st</span>
            </div>
          </div>

          {/* Two characters cheering from the edges */}
          <img src={crowd[6]} width={86} height={86} style={{ position: "absolute", top: 34, right: 40, transform: "rotate(14deg)" }} alt="" />
          <img src={crowd[0]} width={70} height={70} style={{ position: "absolute", top: 70, left: 10, transform: "rotate(-12deg)" }} alt="" />
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [...inter, ...serif, { name: "Display", data: display, weight: 800 as const, style: "normal" as const }],
    },
  );
  image.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400");
  return image;
}
