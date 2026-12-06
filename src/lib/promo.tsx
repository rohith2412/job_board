import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { JSONContent } from "@tiptap/core";
import { connectDB } from "@/lib/mongodb";
import { AI_EMAIL_DOMAIN } from "@/lib/feed-bots";
import type { Recap } from "@/lib/promo-week";
import { Note } from "@/models/Note";
import { Post } from "@/models/Post";
import { SavedJob } from "@/models/SavedJob";
import { User } from "@/models/User";

// Pictures for promoting Reblet on LinkedIn, drawn on the server: a card with how many people have joined, and a
// "screenshot" of a notes page. Both are plain PNGs, uploaded and attached to posts like a drawing's picture.

// Real accounts only: the feed's AI accounts don't count.
export async function userCounts() {
  await connectDB();
  const human = { email: { $not: new RegExp(`@${AI_EMAIL_DOMAIN.replace(/\./g, "\\.")}$`) } };
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const monthAgo = new Date(Date.now() - 30 * 86_400_000);
  const [total, week, month] = await Promise.all([
    User.countDocuments(human),
    User.countDocuments({ ...human, createdAt: { $gte: weekAgo } }),
    User.countDocuments({ ...human, createdAt: { $gte: monthAgo } }),
  ]);
  return { total, week, month };
}

// The last seven days: people who joined, feed posts by real people, notes pages made and jobs added.
export async function weeklyRecap(): Promise<Recap> {
  await connectDB();
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);
  const bots = await User.find({ email: new RegExp(`@${AI_EMAIL_DOMAIN.replace(/\./g, "\\.")}$`) }).distinct("_id");
  const [counts, posts, notes, jobs] = await Promise.all([
    userCounts(),
    Post.countDocuments({ createdAt: { $gte: weekAgo }, author: { $nin: bots } }),
    Note.countDocuments({ createdAt: { $gte: weekAgo } }),
    SavedJob.countDocuments({ featured: true, createdAt: { $gte: weekAgo } }),
  ]);
  return { users: counts.week, posts, notes, jobs };
}

// Inter and JetBrains Mono from Google Fonts, fetched once per server instance (the image renderer can't read woff2).
const fontCache = new Map<string, Promise<ArrayBuffer>>();
function googleFont(family: string, weight: number) {
  const key = `${family}:${weight}`;
  let font = fontCache.get(key);
  if (!font) {
    font = (async () => {
      const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
      if (!url) throw new Error(`No font file for ${key}`);
      return (await fetch(url)).arrayBuffer();
    })();
    font.catch(() => fontCache.delete(key));
    fontCache.set(key, font);
  }
  return font;
}

async function fonts() {
  const [regular, semibold, extrabold, mono] = await Promise.all([
    googleFont("Inter", 400),
    googleFont("Inter", 600),
    googleFont("Inter", 800),
    googleFont("JetBrains Mono", 400),
  ]);
  return [
    { name: "Inter", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Inter", data: extrabold, weight: 800 as const, style: "normal" as const },
    { name: "Mono", data: mono, weight: 400 as const, style: "normal" as const },
  ];
}

let logoCache: Promise<string> | null = null;
function logo() {
  // favicon.png is really a JPEG, so the type comes from the file's first bytes.
  logoCache ??= readFile(path.join(process.cwd(), "public", "favicon.png")).then(
    (b) => `data:${b[0] === 0xff && b[1] === 0xd8 ? "image/jpeg" : "image/png"};base64,${b.toString("base64")}`,
  );
  return logoCache;
}

const INK = "#0f1419";
const MUTED = "#536471";

function Brand({ src, size = 44 }: { src: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} width={size} height={size} style={{ borderRadius: size * 0.24 }} alt="" />
      <span style={{ fontSize: size * 0.72, fontWeight: 800, color: INK, letterSpacing: "-0.02em" }}>Reblet</span>
    </div>
  );
}

// 1920×1080 (16:9): how many people have joined, and how many this week.
export async function milestoneImage(counts: { total: number; week: number }) {
  const [src, fontList] = await Promise.all([logo(), fonts()]);
  const n = counts.total.toLocaleString("en-US");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px 120px",
          fontFamily: "Inter",
          background: "#f7f6f2",
          backgroundImage: "radial-gradient(circle at 88% 18%, rgba(29,155,240,0.16), transparent 38%), radial-gradient(circle at 6% 96%, rgba(0,186,124,0.14), transparent 36%)",
        }}
      >
        <Brand src={src} size={52} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 34, fontWeight: 600, color: MUTED, letterSpacing: "0.14em" }}>PEOPLE ON REBLET</span>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 48, marginTop: 16 }}>
            <span style={{ fontSize: 300, fontWeight: 800, color: INK, letterSpacing: "-0.05em", lineHeight: 0.9 }}>{n}</span>
            {counts.week > 0 && (
              <span style={{ fontSize: 40, fontWeight: 600, color: "#00875a", background: "rgba(0,186,124,0.14)", padding: "16px 32px", borderRadius: 999, marginBottom: 24 }}>
                +{counts.week.toLocaleString("en-US")} this week
              </span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <span style={{ fontSize: 36, color: MUTED }}>Jobs, a community and free notes for students and new tech grads.</span>
          <span style={{ fontSize: 36, fontWeight: 600, color: INK }}>reblet.com</span>
        </div>
      </div>
    ),
    { width: 1920, height: 1080, fonts: fontList },
  );
}

// 1920×1080 (16:9): the week in four numbers.
export async function recapImage(r: Recap) {
  const [src, fontList] = await Promise.all([logo(), fonts()]);
  const end = new Date();
  const start = new Date(end.getTime() - 6 * 86_400_000);
  const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Toronto" });
  const stats = [
    { n: r.users, label: r.users === 1 ? "person joined" : "people joined", color: "#00875a" },
    { n: r.posts, label: r.posts === 1 ? "post in the feed" : "posts in the feed", color: "#1d9bf0" },
    { n: r.notes, label: r.notes === 1 ? "notes page made" : "notes pages made", color: "#7856ff" },
    { n: r.jobs, label: r.jobs === 1 ? "new job" : "new jobs", color: "#e8590c" },
  ];
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px 120px",
          fontFamily: "Inter",
          background: "#f7f6f2",
          backgroundImage: "radial-gradient(circle at 92% 10%, rgba(120,86,255,0.12), transparent 36%), radial-gradient(circle at 4% 100%, rgba(29,155,240,0.12), transparent 36%)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Brand src={src} size={52} />
          <span style={{ fontSize: 32, color: MUTED }}>
            {day(start)} – {day(end)}
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 48 }}>
          <span style={{ fontSize: 34, fontWeight: 600, color: MUTED, letterSpacing: "0.14em" }}>THIS WEEK ON REBLET</span>
          <div style={{ display: "flex", gap: 32 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, background: "#ffffff", border: "2px solid #e7e5df", borderRadius: 28, padding: "44px 40px" }}>
                <span style={{ fontSize: 120, fontWeight: 800, color: INK, letterSpacing: "-0.04em", lineHeight: 1 }}>{s.n.toLocaleString("en-US")}</span>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 16, height: 16, borderRadius: 8, background: s.color }} />
                  <span style={{ fontSize: 32, color: MUTED }}>{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <span style={{ fontSize: 36, color: MUTED }}>Jobs, a community and free notes for students and new tech grads.</span>
          <span style={{ fontSize: 36, fontWeight: 600, color: INK }}>reblet.com</span>
        </div>
      </div>
    ),
    { width: 1920, height: 1080, fonts: fontList },
  );
}

// ---- A notes page, drawn like a screenshot of the app ----

const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function textOf(node: JSONContent | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  return (node.content ?? []).map(textOf).join("");
}

const Row = ({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) => <div style={{ display: "flex", ...style }}>{children}</div>;

function Block({ node, depth = 0 }: { node: JSONContent; depth?: number }): React.ReactNode {
  const kids = node.content ?? [];
  switch (node.type) {
    case "heading": {
      const level = Number(node.attrs?.level ?? 1);
      const size = level === 1 ? 38 : level === 2 ? 31 : 26;
      return <Row style={{ fontSize: size, fontWeight: 800, color: INK, marginTop: 14, letterSpacing: "-0.02em" }}>{textOf(node)}</Row>;
    }
    case "paragraph": {
      const t = textOf(node);
      return t ? <Row style={{ fontSize: 24, color: "#2f3336", lineHeight: 1.55 }}>{t}</Row> : <Row style={{ height: 10 }}>{""}</Row>;
    }
    case "bulletList":
    case "orderedList":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {kids.map((li, i) => (
            <Row key={i} style={{ gap: 14, paddingLeft: depth * 28 }}>
              <span style={{ fontSize: 24, color: MUTED, width: 26 }}>{node.type === "orderedList" ? `${i + 1}.` : "•"}</span>
              <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 6 }}>
                {(li.content ?? []).map((c, j) => (
                  <Block key={j} node={c} depth={depth + 1} />
                ))}
              </div>
            </Row>
          ))}
        </div>
      );
    case "taskList":
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {kids.map((item, i) => {
            const done = Boolean(item.attrs?.checked);
            return (
              <Row key={i} style={{ gap: 16, alignItems: "center" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 28,
                    height: 28,
                    borderRadius: 8,
                    border: done ? "none" : "2.5px solid #cfd9de",
                    background: done ? "#1d9bf0" : "white",
                    color: "white",
                    fontSize: 18,
                    fontWeight: 800,
                  }}
                >
                  {done ? "✓" : ""}
                </div>
                <span style={{ fontSize: 24, color: done ? "#8b98a5" : "#2f3336", textDecoration: done ? "line-through" : "none" }}>{textOf(item)}</span>
              </Row>
            );
          })}
        </div>
      );
    case "blockquote":
      return <Row style={{ borderLeft: "4px solid #0f1419", paddingLeft: 22, fontSize: 25, color: "#2f3336", fontStyle: "italic" }}>{textOf(node)}</Row>;
    case "callout":
      return (
        <Row style={{ gap: 16, background: "#f1f8fe", borderRadius: 18, padding: "20px 24px", alignItems: "flex-start" }}>
          <span style={{ fontSize: 26 }}>{typeof node.attrs?.icon === "string" && node.attrs.icon ? node.attrs.icon : "💡"}</span>
          <span style={{ fontSize: 23, color: "#2f3336", lineHeight: 1.5, flex: 1 }}>{textOf(node)}</span>
        </Row>
      );
    case "codeBlock":
      return (
        <div style={{ display: "flex", flexDirection: "column", background: "#0f1419", borderRadius: 18, padding: "22px 26px", fontFamily: "Mono", fontSize: 20, color: "#e7e9ea", lineHeight: 1.6 }}>
          {textOf(node)
            .split("\n")
            .slice(0, 10)
            .map((l, i) => (
              <span key={i} style={{ whiteSpace: "pre" }}>{l || " "}</span>
            ))}
        </div>
      );
    case "horizontalRule":
      return <Row style={{ height: 2, background: "#eff3f4", margin: "8px 0" }}>{""}</Row>;
    case "pageLink":
      return (
        <Row style={{ gap: 12, fontSize: 24, fontWeight: 600, color: INK, alignItems: "center" }}>
          <span>📄</span>
          <span style={{ borderBottom: "2px solid #cfd9de" }}>Sub-page</span>
        </Row>
      );
    case "drawing":
      return (
        <Row style={{ height: 160, borderRadius: 18, border: "2px dashed #cfd9de", alignItems: "center", justifyContent: "center", fontSize: 22, color: MUTED }}>
          ✏️ Drawing
        </Row>
      );
    case "table":
      return (
        <div style={{ display: "flex", flexDirection: "column", border: "2px solid #eff3f4", borderRadius: 14, overflow: "hidden" }}>
          {kids.slice(0, 6).map((row, i) => (
            <Row key={i} style={{ borderTop: i ? "2px solid #eff3f4" : "none", background: i === 0 ? "#f7f9f9" : "white" }}>
              {(row.content ?? []).slice(0, 4).map((cell, j) => (
                <span key={j} style={{ flex: 1, padding: "12px 16px", fontSize: 20, fontWeight: i === 0 ? 600 : 400, color: "#2f3336", borderLeft: j ? "2px solid #eff3f4" : "none" }}>
                  {textOf(cell)}
                </span>
              ))}
            </Row>
          ))}
        </div>
      );
    case "details":
      return (
        <Row style={{ gap: 12, fontSize: 24, color: "#2f3336" }}>
          <span style={{ color: MUTED }}>▸</span>
          <span>{textOf(kids[0])}</span>
        </Row>
      );
    default:
      return null;
  }
}

// 1920×1080 (16:9): the page as it looks in the app, in a browser window on a soft gradient, cut off with a
// fade when it's longer than the screen.
export async function noteImage(page: { title: string; icon: string; content: JSONContent | null; updatedAt: Date }) {
  const [src, fontList] = await Promise.all([logo(), fonts()]);
  const blocks = (page.content?.content ?? []).slice(0, 40);
  const edited = page.updatedAt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", padding: "56px 72px 0", fontFamily: "Inter", background: "linear-gradient(160deg, #e6f3fd 0%, #f3effb 55%, #fdf3ea 100%)" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            background: "white",
            borderRadius: "24px 24px 0 0",
            boxShadow: "0 30px 80px -20px rgba(15,20,25,0.25), 0 0 0 1px rgba(15,20,25,0.06)",
            overflow: "hidden",
          }}
        >
          {/* Browser bar */}
          <Row style={{ height: 58, flexShrink: 0, alignItems: "center", gap: 10, padding: "0 24px", background: "#f7f9f9", borderBottom: "2px solid #eff3f4" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <div key={c} style={{ width: 15, height: 15, borderRadius: 999, background: c }} />
            ))}
            <Row style={{ flex: 1, justifyContent: "center" }}>
              <span style={{ fontSize: 18, color: MUTED, background: "white", padding: "7px 40px", borderRadius: 999, border: "2px solid #eff3f4" }}>reblet.com/notes</span>
            </Row>
            <div style={{ width: 65 }} />
          </Row>
          {/* App bar */}
          <Row style={{ height: 76, flexShrink: 0, alignItems: "center", gap: 18, padding: "0 28px", borderBottom: "2px solid #eff3f4" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={38} height={38} style={{ borderRadius: 10 }} alt="" />
            <span style={{ fontSize: 26, fontWeight: 800, color: INK, width: 200 }}>Notes</span>
            <span style={{ fontSize: 19, color: "#8b98a5", background: "#f7f9f9", padding: "12px 22px", borderRadius: 999, width: 520 }}>🔍  Search notes</span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 19, fontWeight: 700, color: "white", background: INK, padding: "12px 24px", borderRadius: 999 }}>+  New page</span>
          </Row>
          <Row style={{ flex: 1 }}>
            {/* Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", width: 300, flexShrink: 0, borderRight: "2px solid #eff3f4", padding: "24px 18px", gap: 4 }}>
              <span style={{ fontSize: 21, color: "#2f3336", padding: "10px 14px" }}>🏠  Home</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: "#8b98a5", letterSpacing: "0.1em", padding: "20px 14px 8px" }}>PAGES</span>
              <span style={{ fontSize: 21, fontWeight: 700, color: INK, background: "#eff3f4", borderRadius: 999, padding: "10px 16px" }}>
                {`${page.icon || "📄"}  ${short(page.title || "Untitled", 18)}`}
              </span>
              <span style={{ fontSize: 21, color: "#1d9bf0", padding: "12px 14px" }}>+  Add a page</span>
            </div>
            {/* Page */}
            <div style={{ display: "flex", flexDirection: "column", flex: 1, position: "relative", overflow: "hidden" }}>
              <Row style={{ height: 62, flexShrink: 0, alignItems: "center", padding: "0 32px", borderBottom: "2px solid #eff3f4", gap: 12 }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: INK }}>{`${page.icon ? `${page.icon}  ` : ""}${short(page.title || "Untitled", 48)}`}</span>
                <div style={{ flex: 1 }} />
                <span style={{ fontSize: 18, color: "#8b98a5" }}>✓ Saved</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: "#1d9bf0", background: "#e8f5fe", padding: "8px 20px", borderRadius: 999 }}>Share</span>
              </Row>
              <div style={{ display: "flex", flexDirection: "column", width: 940, alignSelf: "center", padding: "44px 0 0", gap: 16 }}>
                {/* The column is cut off at the bottom, so nothing in it may shrink to fit. */}
                {page.icon && <span style={{ fontSize: 60, lineHeight: 1, flexShrink: 0 }}>{page.icon}</span>}
                <span style={{ fontSize: 54, fontWeight: 800, color: INK, letterSpacing: "-0.03em", lineHeight: 1.1, flexShrink: 0 }}>{page.title || "Untitled"}</span>
                <span style={{ fontSize: 19, color: "#8b98a5", marginBottom: 8, flexShrink: 0 }}>Edited {edited}</span>
                {blocks.map((b, i) => (
                  <div key={i} style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
                    <Block node={b} />
                  </div>
                ))}
              </div>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 160, backgroundImage: "linear-gradient(to bottom, rgba(255,255,255,0), #ffffff)" }} />
            </div>
          </Row>
        </div>
      </div>
    ),
    { width: 1920, height: 1080, fonts: fontList },
  );
}
