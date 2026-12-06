import { ImageResponse } from "next/og";
import { BH, BW, DESIGN_KINDS, H as DH, STYLE, W as DW, type DesignLayout } from "@/lib/design-drawing";

// Kalam, a hand-written face close to Excalidraw's, as TTF from Google Fonts (the image renderer can't read woff2),
// fetched once per server instance.
const fonts = new Map<number, Promise<ArrayBuffer>>();
function kalam(weight: 400 | 700) {
  let font = fonts.get(weight);
  if (!font) {
    font = (async () => {
      const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Kalam:wght@${weight}`)).text();
      const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
      if (!url) throw new Error("No Kalam font file");
      return (await fetch(url)).arrayBuffer();
    })();
    font.catch(() => fonts.delete(weight));
    fonts.set(weight, font);
  }
  return font;
}

// 1920×1080: a system design drawing made by autopilot, drawn the way the Excalidraw page looks (a hand-written
// font, the same boxes, colours and numbered steps), since the drawing page itself can only be exported in a browser.
export async function designImage(layout: DesignLayout) {
  const [hand, handBold] = await Promise.all([kalam(400), kalam(700)]);
  const fontList = [
    { name: "Hand", data: hand, weight: 400 as const, style: "normal" as const },
    { name: "Hand", data: handBold, weight: 700 as const, style: "normal" as const },
  ];
  const ink = "#1e1e1e";
  const muted = "#495057";
  const { spec } = layout;
  const used = DESIGN_KINDS.filter((k) => layout.boxes.some((b) => b.kind === k));
  const arrow = (p: [number, number][]) => {
    const [[x0, y0], [x1, y1]] = p;
    const a = Math.atan2(y1 - y0, x1 - x0);
    const head = (d: number) => `${x1 - 16 * Math.cos(a + d)},${y1 - 16 * Math.sin(a + d)}`;
    return { line: `M${x0},${y0} L${x1},${y1}`, head: `M${head(0.45)} L${x1},${y1} L${head(-0.45)}` };
  };
  const Dot = ({ n, x, y }: { n: number; x: number; y: number }) => (
    <div style={{ position: "absolute", left: x - 15, top: y - 15, width: 30, height: 30, borderRadius: 15, background: ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700 }}>
      {n}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: DW, height: DH, display: "flex", position: "relative", background: "#ffffff", fontFamily: "Hand", color: ink }}>
        <svg width={DW} height={DH} style={{ position: "absolute", left: 0, top: 0 }}>
          {layout.links.map((l, i) => {
            const a = arrow(l.points);
            return (
              <g key={i}>
                <path d={a.line} stroke={ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
                <path d={a.head} stroke={ink} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>
        <span style={{ position: "absolute", left: 60, top: 40, fontSize: 46, fontWeight: 700 }}>{spec.title}</span>
        <span style={{ position: "absolute", left: 60, top: 112, fontSize: 22, color: muted }}>{spec.subtitle}</span>
        <div style={{ position: "absolute", left: 60, top: 168, display: "flex", gap: 32 }}>
          {used.map((k) => (
            <div key={k} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 17, color: muted }}>
              <div style={{ width: 20, height: 20, background: STYLE[k].bg, border: `2px ${STYLE[k].dash ? "dashed" : "solid"} ${STYLE[k].stroke}` }} />
              {STYLE[k].label}
            </div>
          ))}
        </div>
        {layout.boxes.map((b) => (
          <div
            key={b.id}
            style={{
              position: "absolute",
              left: b.x,
              top: b.y,
              width: BW,
              height: BH,
              borderRadius: 14,
              background: STYLE[b.kind].bg,
              border: `2.5px ${STYLE[b.kind].dash ? "dashed" : "solid"} ${STYLE[b.kind].stroke}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
            }}
          >
            <span style={{ fontSize: 22, fontWeight: 700 }}>{b.name}</span>
            {b.detail && <span style={{ fontSize: 16, color: muted }}>{b.detail}</span>}
          </div>
        ))}
        {layout.note && spec.numbers?.length ? (
          <div style={{ position: "absolute", left: layout.note.x, top: layout.note.y, width: layout.note.w, height: layout.note.h, borderRadius: 14, background: "#fff9db", border: "2.5px solid #f59f00", display: "flex", flexDirection: "column", padding: "18px 20px", gap: 4 }}>
            <span style={{ fontSize: 21, fontWeight: 700, marginBottom: 10 }}>Back of the envelope</span>
            {spec.numbers.map((n, i) => (
              <span key={i} style={{ fontSize: 18, color: muted, minHeight: 22 }}>
                {n}
              </span>
            ))}
          </div>
        ) : null}
        {layout.links.map((l, i) => (l.step ? <Dot key={i} n={l.step} x={l.mid[0]} y={l.mid[1]} /> : null))}
        <span style={{ position: "absolute", left: 60, top: 826, fontSize: 24, fontWeight: 700 }}>How it works</span>
        {layout.steps.map((st) => (
          <div key={st.n} style={{ position: "absolute", left: st.x, top: st.y, width: 560, display: "flex", gap: 12 }}>
            <div style={{ width: 30, height: 30, flexShrink: 0, borderRadius: 15, background: ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700 }}>
              {st.n}
            </div>
            <span style={{ fontSize: 18, color: muted, lineHeight: 1.25 }}>{st.lines.join(" ")}</span>
          </div>
        ))}
        <span style={{ position: "absolute", right: 60, top: 1026, fontSize: 17, color: "#868e96" }}>Made with Reblet Notes</span>
      </div>
    ),
    { width: DW, height: DH, fonts: fontList },
  );
}
