import { ImageResponse } from "next/og";
import { connectDB } from "@/lib/mongodb";
import { AI_EMAIL_DOMAIN } from "@/lib/feed-bots";
import { User } from "@/models/User";
import { interFonts, logo } from "@/lib/og-assets";

// The "people on Reblet" picture for LinkedIn: a dark card with the total, this week's jump and a chart of how the
// count grew over the last 12 weeks. Real accounts only: the feed's AI accounts don't count.

const WEEKS = 12;
const DAY = 86_400_000;
const human = () => ({ email: { $not: new RegExp(`@${AI_EMAIL_DOMAIN.replace(/\./g, "\\.")}$`) } });

export type Growth = { total: number; week: number; month: number; points: number[] };

// The total now, the last 7 and 30 days, and the total at the end of each of the last 12 weeks (oldest first, ending now).
export async function userGrowth(): Promise<Growth> {
  await connectDB();
  const now = Date.now();
  const ends = Array.from({ length: WEEKS + 1 }, (_, i) => new Date(now - (WEEKS - i) * 7 * DAY));
  const [points, month] = await Promise.all([
    Promise.all(ends.map((d) => User.countDocuments({ ...human(), createdAt: { $lt: d } }))),
    User.countDocuments({ ...human(), createdAt: { $gte: new Date(now - 30 * DAY) } }),
  ]);
  // Accounts made before createdAt existed count from the start, so the last point is the real total.
  const total = await User.countDocuments(human());
  const missing = total - points[WEEKS];
  const fixed = points.map((p) => p + missing);
  return { total, week: total - fixed[WEEKS - 1], month, points: fixed };
}

const BG = "#0b100e";
const WHITE = "#f4f7f5";
const MUTED = "#8a9a92";
const GREEN = "#4ade80";

// Chart area, in pixels inside the card.
const CW = 900;
const CH = 470;

// A smooth line through the points (Catmull-Rom as cubic Béziers), never overshooting below zero.
function curve(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(CH, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(CH, p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

// A round top for the y scale: 128 → 150, 1,240 → 1,500.
function niceMax(v: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(v, 1)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * step >= v * 1.08) return m * step;
  return 10 * step;
}

// Grid lines at round numbers: 50 · 100 · 150, not 38 · 75 · 113.
function ticks(top: number) {
  for (const k of [3, 4, 5, 2]) if (Number.isInteger(top / k) && /^(1|2|25|5)0*$/.test(String(top / k))) return Array.from({ length: k }, (_, i) => (top / k) * (i + 1));
  return [top];
}

function Chart({ all }: { all: number[] }) {
  // Start the week before the first sign-ups, so the line isn't flat at zero for half the chart.
  const firstUp = all.findIndex((v) => v > 0);
  const points = all.slice(Math.min(Math.max(0, firstUp - 1), all.length - 5));
  const weeks = points.length - 1;
  const top = niceMax(Math.max(...points));
  const pad = 40;
  const xy = points.map((v, i) => [pad + (i / (points.length - 1)) * (CW - pad * 2), CH - (v / top) * CH] as [number, number]);
  const line = curve(xy);
  const area = `${line} L${xy.at(-1)![0]},${CH} L${xy[0][0]},${CH} Z`;
  const [ex, ey] = xy.at(-1)!;
  const grid = ticks(top).map((v) => ({ y: CH - (v / top) * CH, label: v.toLocaleString("en-US") }));
  return (
    <div style={{ display: "flex", flexDirection: "column", width: CW }}>
      <div style={{ display: "flex", position: "relative", width: CW, height: CH }}>
        <svg width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs>
            <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={GREEN} stopOpacity="0.42" />
              <stop offset="100%" stopColor={GREEN} stopOpacity="0" />
            </linearGradient>
          </defs>
          {grid.map((g) => (
            <line key={g.y} x1="0" x2={CW} y1={g.y} y2={g.y} stroke="rgba(255,255,255,0.07)" strokeWidth="2" strokeDasharray="6 10" />
          ))}
          <line x1="0" x2={CW} y1={CH - 1} y2={CH - 1} stroke="rgba(255,255,255,0.18)" strokeWidth="2" />
          <path d={area} fill="url(#fill)" />
          <path d={line} fill="none" stroke={GREEN} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={ex} cy={ey} r="34" fill={GREEN} fillOpacity="0.16" />
          <circle cx={ex} cy={ey} r="15" fill={BG} stroke={GREEN} strokeWidth="7" />
        </svg>
        {grid.map((g) => (
          <span key={g.label} style={{ position: "absolute", left: -8, top: g.y - 34, fontSize: 22, color: "rgba(255,255,255,0.32)", transform: "translateX(-100%)" }}>
            {g.label}
          </span>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontSize: 24, color: MUTED }}>
        <span>{weeks} weeks ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

// 1920×1080 (16:9).
export async function milestoneImage(g: Growth) {
  const [src, fonts] = await Promise.all([logo(), interFonts()]);
  const n = g.total.toLocaleString("en-US");
  const since = g.month > g.week ? `+${g.month.toLocaleString("en-US")} in the last 30 days` : "";
  const date = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "America/Toronto" }).toUpperCase();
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
          backgroundImage: "radial-gradient(circle at 78% 62%, rgba(74,222,128,0.20), transparent 46%), radial-gradient(circle at 0% 0%, rgba(74,222,128,0.07), transparent 40%)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={56} height={56} style={{ borderRadius: 14 }} alt="" />
            <span style={{ fontSize: 40, fontWeight: 900, letterSpacing: "-0.02em" }}>Reblet</span>
          </div>
          <span style={{ fontSize: 24, fontWeight: 600, color: MUTED, letterSpacing: "0.18em" }}>{date}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", marginBottom: 56 }}>
            <span style={{ fontSize: 30, fontWeight: 600, color: GREEN, letterSpacing: "0.2em" }}>PEOPLE ON REBLET</span>
            <span style={{ fontSize: n.length > 5 ? 230 : 290, fontWeight: 900, letterSpacing: "-0.055em", lineHeight: 1, marginTop: 18, marginLeft: -10 }}>{n}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 34 }}>
              {g.week > 0 && (
                <span style={{ fontSize: 34, fontWeight: 600, color: BG, background: GREEN, padding: "12px 28px", borderRadius: 999 }}>
                  ▲ {g.week.toLocaleString("en-US")} this week
                </span>
              )}
              {since && <span style={{ fontSize: 32, color: MUTED }}>{since}</span>}
            </div>
          </div>
          <Chart all={g.points} />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderTop: "2px solid rgba(255,255,255,0.08)", paddingTop: 30 }}>
          <span style={{ fontSize: 30, color: MUTED }}>Jobs, a community and free notes for students and new tech grads.</span>
          <span style={{ fontSize: 30, fontWeight: 600 }}>reblet.com</span>
        </div>
      </div>
    ),
    { width: 1920, height: 1080, fonts },
  );
}
