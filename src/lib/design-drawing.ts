// System design drawings, laid out on a 1920×1080 (16:9) board in the same style as the Uber drawing: a title,
// a colour key, up to 18 boxes in a 6×3 grid, arrows between them with numbered steps, a "back of the envelope"
// note and the steps explained underneath. A short spec (written by hand or by AI) goes in; the positions come out,
// and from them the Excalidraw elements for the drawing page (and, in promo.tsx, the picture for the post).

export const DESIGN_KINDS = ["app", "gateway", "service", "storage", "stream", "external"] as const;
export type DesignKind = (typeof DESIGN_KINDS)[number];

export type DesignSpec = {
  title: string;
  subtitle: string;
  boxes: { id: string; name: string; detail: string; kind: DesignKind; col?: number; row?: number }[];
  // `step` puts a numbered dot on the arrow, matching the step of that number below.
  links: { from: string; to: string; step?: number }[];
  steps: string[];
  numbers?: string[];
};

export const STYLE: Record<DesignKind, { bg: string; stroke: string; dash?: boolean; label: string }> = {
  app: { bg: "#ffd8a8", stroke: "#e8590c", label: "App" },
  gateway: { bg: "#e9ecef", stroke: "#495057", label: "Gateway" },
  service: { bg: "#a5d8ff", stroke: "#1971c2", label: "Service" },
  storage: { bg: "#b2f2bb", stroke: "#2f9e44", label: "Storage" },
  stream: { bg: "#ffec99", stroke: "#f08c00", label: "Stream" },
  external: { bg: "transparent", stroke: "#868e96", dash: true, label: "Outside service" },
};

export const W = 1920;
export const H = 1080;
export const BW = 240;
export const BH = 100;
const STEP_X = 305;
const X0 = 60;
const ROWS = [230, 440, 650];
const GAP = 6;

const col = (c: number) => X0 + (c - 1) * STEP_X;

export type PlacedBox = DesignSpec["boxes"][number] & { x: number; y: number };
export type PlacedLink = { from: PlacedBox; to: PlacedBox; points: [number, number][]; step?: number; mid: [number, number] };
export type DesignLayout = {
  spec: DesignSpec;
  boxes: PlacedBox[];
  links: PlacedLink[];
  note: { x: number; y: number; w: number; h: number } | null;
  steps: { n: number; lines: string[]; x: number; y: number }[];
};

// Where each kind goes when the spec doesn't say: clients on the left, data on the right.
const HOME: Record<DesignKind, number[]> = {
  app: [1, 2],
  gateway: [2, 3, 1],
  service: [3, 4, 2, 5],
  storage: [5, 4, 6],
  stream: [5, 6, 4],
  external: [6, 5, 4],
};

const clean = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "");

// Checks and trims a spec (from AI or by hand), so a bad one fails here rather than drawing a broken page.
export function readSpec(raw: unknown): DesignSpec | null {
  const r = raw as Partial<DesignSpec>;
  if (!r || typeof r !== "object" || !Array.isArray(r.boxes) || !Array.isArray(r.links)) return null;
  const ids = new Set<string>();
  const boxes = r.boxes.slice(0, 16).flatMap((b) => {
    const id = clean(b?.id, 40);
    const kind = DESIGN_KINDS.includes(b?.kind as DesignKind) ? (b.kind as DesignKind) : "service";
    if (!id || ids.has(id) || !clean(b?.name, 24)) return [];
    ids.add(id);
    const c = Number(b.col);
    const rw = Number(b.row);
    return [{ id, name: clean(b.name, 24), detail: clean(b.detail, 30), kind, ...(c >= 1 && c <= 6 ? { col: Math.round(c) } : {}), ...(rw >= 0 && rw <= 2 ? { row: Math.round(rw) } : {}) }];
  });
  const links = r.links.slice(0, 24).flatMap((l) => {
    const from = clean(l?.from, 40);
    const to = clean(l?.to, 40);
    const step = Number(l?.step);
    if (!ids.has(from) || !ids.has(to) || from === to) return [];
    return [{ from, to, ...(step >= 1 && step <= 6 ? { step: Math.round(step) } : {}) }];
  });
  const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => clean(s, 110)).filter(Boolean).slice(0, 6);
  const numbers = (Array.isArray(r.numbers) ? r.numbers : []).map((s) => clean(s, 26)).slice(0, 8);
  const title = clean(r.title, 60);
  if (!title || boxes.length < 5 || links.length < 4 || steps.length < 3) return null;
  return { title, subtitle: clean(r.subtitle, 100), boxes, links, steps, numbers };
}

// The AI writes a design as three lanes instead of grid cells: row 0 the main request path, row 1 the way back or the
// read path, row 2 the background pipeline. Neighbours in a lane sit side by side, so the arrows between them can't
// cross anything; `arrow` says which way that arrow points ("back" = from this box to the one before it). `cross`
// joins boxes in neighbouring lanes. The layout code places everything.
type LaneBox = { id?: unknown; name?: unknown; detail?: unknown; kind?: unknown; arrow?: unknown; step?: unknown };
export function fromLanes(raw: unknown): DesignSpec | null {
  const r = raw as { title?: unknown; subtitle?: unknown; lanes?: unknown; cross?: unknown; steps?: unknown; numbers?: unknown };
  if (!r || !Array.isArray(r.lanes)) return null;
  const boxes: DesignSpec["boxes"] = [];
  const links: DesignSpec["links"] = [];
  (r.lanes as LaneBox[][]).slice(0, 3).forEach((lane, row) => {
    if (!Array.isArray(lane)) return;
    lane.slice(0, row === 2 ? 6 : 5).forEach((b, i) => {
      const id = clean(b?.id, 40);
      if (!id) return;
      boxes.push({ id, name: clean(b.name, 24), detail: clean(b.detail, 30), kind: (DESIGN_KINDS.includes(b.kind as DesignKind) ? b.kind : "service") as DesignKind, col: i + 1, row });
      const prev = i > 0 ? clean(lane[i - 1]?.id, 40) : "";
      const step = Number(b.step) || undefined;
      if (prev && b.arrow !== "none") links.push(b.arrow === "back" ? { from: id, to: prev, step } : { from: prev, to: id, step });
    });
  });
  for (const c of Array.isArray(r.cross) ? (r.cross as { from?: unknown; to?: unknown; step?: unknown }[]) : []) {
    links.push({ from: clean(c?.from, 40), to: clean(c?.to, 40), step: Number(c?.step) || undefined });
  }
  return readSpec({ title: r.title, subtitle: r.subtitle, boxes, links, steps: r.steps, numbers: r.numbers });
}

// What's wrong with a laid-out design, in words the AI can act on; empty when it's fine to draw.
export function designProblems(layout: DesignLayout) {
  const problems: string[] = [];
  const crossing = crossingLinks(layout);
  if (crossing.length) problems.push(`These cross links pass over other boxes: ${crossing.map((c) => `${c.from.id} → ${c.to.id}`).join(", ")}. Cross links may only join boxes in neighbouring lanes whose positions differ by at most 1.`);
  const linked = new Set(layout.links.flatMap((l) => [l.from.id, l.to.id]));
  const alone = layout.boxes.filter((b) => !linked.has(b.id)).map((b) => b.id);
  if (alone.length) problems.push(`These boxes have no arrow to or from them: ${alone.join(", ")}. Connect them or leave them out.`);
  const steps = new Set(layout.links.flatMap((l) => (l.step ? [l.step] : [])));
  const missing = [1, 2, 3, 4, 5, 6].filter((n) => n <= layout.spec.steps.length && !steps.has(n));
  if (missing.length) problems.push(`No arrow is marked with step ${missing.join(", ")}. Mark exactly one arrow for each step.`);
  return { problems, crossing };
}

// The point where the line from a box's centre towards (tx, ty) leaves the box, pushed out by the gap.
function edgePoint(b: PlacedBox, tx: number, ty: number): [number, number] {
  const cx = b.x + BW / 2;
  const cy = b.y + BH / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  const sx = dx === 0 ? Infinity : (BW / 2 + GAP) / Math.abs(dx);
  const sy = dy === 0 ? Infinity : (BH / 2 + GAP) / Math.abs(dy);
  const s = Math.min(sx, sy);
  return [Math.round(cx + dx * s), Math.round(cy + dy * s)];
}

function wrap(text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && (line + " " + word).length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  if (lines.length > 2) lines.splice(1, lines.length - 1, `${lines.slice(1).join(" ").slice(0, width - 1).trimEnd()}…`);
  return lines;
}

export function layoutDesign(spec: DesignSpec): DesignLayout {
  const wantsNote = (spec.numbers?.filter(Boolean).length ?? 0) >= 3;
  const taken = new Set<string>();
  // The note takes the top two cells of the last column.
  if (wantsNote) ["6:0", "6:1"].forEach((k) => taken.add(k));
  const free = (c: number) => [0, 1, 2].find((r) => !taken.has(`${c}:${r}`));

  const placed: PlacedBox[] = [];
  // Boxes with a fixed cell first, then the rest by their kind's preferred columns.
  for (const b of [...spec.boxes].sort((a, c) => Number(c.col != null && c.row != null) - Number(a.col != null && a.row != null))) {
    let cell: [number, number] | null = null;
    if (b.col != null && b.row != null && !taken.has(`${b.col}:${b.row}`)) cell = [b.col, b.row];
    else if (b.col != null && free(b.col) != null) cell = [b.col, free(b.col)!];
    else {
      for (const c of [...HOME[b.kind], 1, 2, 3, 4, 5, 6]) {
        const r = free(c);
        if (r != null) {
          cell = [c, r];
          break;
        }
      }
    }
    if (!cell) continue;
    taken.add(`${cell[0]}:${cell[1]}`);
    placed.push({ ...b, col: cell[0], row: cell[1], x: col(cell[0]), y: ROWS[cell[1]] });
  }
  const byId = new Map(placed.map((b) => [b.id, b]));

  // Each step number marks one arrow only.
  const stepped = new Set<number>();
  const links: PlacedLink[] = spec.links.flatMap((l) => {
    const from = byId.get(l.from);
    const to = byId.get(l.to);
    if (!from || !to) return [];
    const step = l.step && !stepped.has(l.step) ? l.step : undefined;
    if (step) stepped.add(step);
    const a = edgePoint(from, to.x + BW / 2, to.y + BH / 2);
    const b = edgePoint(to, from.x + BW / 2, from.y + BH / 2);
    return [{ from, to, points: [a, b], step, mid: [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)] }];
  });

  const steps = spec.steps.map((s, i) => ({ n: i + 1, lines: wrap(s, 57), x: X0 + (i % 3) * 600, y: 880 + Math.floor(i / 3) * 80 }));
  return { spec, boxes: placed, links, note: wantsNote ? { x: col(6), y: ROWS[0], w: BW, h: ROWS[1] + BH - ROWS[0] } : null, steps };
}

// Arrows that pass through a box other than their own two, which makes a drawing hard to read.
export function crossingLinks(layout: DesignLayout) {
  const pad = 4;
  return layout.links.filter((l) => {
    const [[x0, y0], [x1, y1]] = l.points;
    return layout.boxes.some((b) => {
      if (b.id === l.from.id || b.id === l.to.id) return false;
      for (let i = 1; i < 40; i++) {
        const x = x0 + ((x1 - x0) * i) / 40;
        const y = y0 + ((y1 - y0) * i) / 40;
        if (x > b.x - pad && x < b.x + BW + pad && y > b.y - pad && y < b.y + BH + pad) return true;
      }
      return false;
    }) || (layout.note != null && (() => {
      const n = layout.note!;
      for (let i = 1; i < 40; i++) {
        const x = x0 + ((x1 - x0) * i) / 40;
        const y = y0 + ((y1 - y0) * i) / 40;
        if (x > n.x && x < n.x + n.w && y > n.y && y < n.y + n.h) return true;
      }
      return false;
    })());
  });
}

// ---- Excalidraw elements ----

const INK = "#1e1e1e";
const MUTED = "#495057";
const FAINT = "#868e96";
const FONT = 5; // Excalifont
const LH = 1.25;

type El = Record<string, unknown> & { id: string; width: number; boundElements: { id: string; type: string }[] };

export function toExcalidraw(layout: DesignLayout): El[] {
  const els: El[] = [];
  let n = 0;
  const id = (p: string) => `${p}-${(++n).toString(36)}`;
  const seed = () => Math.floor(Math.random() * 2 ** 31);
  const base = (type: string, x: number, y: number, w: number, h: number, o: { stroke?: string; bg?: string; sw?: number; dash?: boolean; rough?: number; groups?: string[]; round?: boolean; locked?: boolean; id?: string } = {}): El => ({
    id: o.id ?? id(type),
    type,
    x,
    y,
    width: w,
    height: h,
    angle: 0,
    strokeColor: o.stroke ?? INK,
    backgroundColor: o.bg ?? "transparent",
    fillStyle: "solid",
    strokeWidth: o.sw ?? 2,
    strokeStyle: o.dash ? "dashed" : "solid",
    roughness: o.rough ?? 1,
    opacity: 100,
    groupIds: o.groups ?? [],
    frameId: null,
    index: null,
    roundness: o.round === false ? null : { type: 3 },
    seed: seed(),
    version: 1,
    versionNonce: seed(),
    isDeleted: false,
    boundElements: [],
    updated: 1,
    link: null,
    locked: o.locked ?? false,
  });
  const measure = (s: string, size: number) => Math.ceil(s.length * size * 0.56);
  const text = (str: string, x: number, y: number, size: number, o: { align?: "left" | "center" | "right"; color?: string; groups?: string[] } = {}) => {
    const lines = str.split("\n");
    const w = Math.max(...lines.map((l) => measure(l, size)));
    const h = Math.round(lines.length * size * LH);
    const align = o.align ?? "left";
    const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    const t = base("text", left, y, w, h, { groups: o.groups, round: false, stroke: o.color ?? INK, sw: 1 });
    Object.assign(t, { text: str, fontSize: size, fontFamily: FONT, textAlign: align, verticalAlign: "top", containerId: null, originalText: str, autoResize: true, lineHeight: LH });
    els.push(t);
    return t;
  };
  const badge = (num: number, cx: number, cy: number) => {
    const g = id("g");
    const d = 30;
    els.push(base("ellipse", cx - d / 2, cy - d / 2, d, d, { bg: INK, stroke: INK, groups: [g], rough: 0, round: false }));
    text(String(num), cx, cy - 12, 18, { align: "center", color: "#ffffff", groups: [g] });
  };

  const { spec } = layout;
  const rects = new Map<string, El>();
  for (const b of layout.boxes) {
    const g = id("g");
    const st = STYLE[b.kind];
    const r = base("rectangle", b.x, b.y, BW, BH, { bg: st.bg, stroke: st.stroke, dash: st.dash, groups: [g] });
    els.push(r);
    rects.set(b.id, r);
    text(b.name, b.x + BW / 2, b.y + 20, 21, { align: "center", groups: [g] });
    if (b.detail) text(b.detail, b.x + BW / 2, b.y + 56, 16, { align: "center", color: MUTED, groups: [g] });
  }

  for (const l of layout.links) {
    const [[x0, y0], [x1, y1]] = l.points;
    const a = base("arrow", x0, y0, Math.abs(x1 - x0), Math.abs(y1 - y0), {});
    a.roundness = { type: 2 };
    const from = rects.get(l.from.id)!;
    const to = rects.get(l.to.id)!;
    Object.assign(a, {
      points: [
        [0, 0],
        [x1 - x0, y1 - y0],
      ],
      lastCommittedPoint: null,
      elbowed: false,
      startBinding: { elementId: from.id, focus: 0, gap: GAP },
      endBinding: { elementId: to.id, focus: 0, gap: GAP },
      startArrowhead: null,
      endArrowhead: "arrow",
    });
    from.boundElements.push({ id: a.id, type: "arrow" });
    to.boundElements.push({ id: a.id, type: "arrow" });
    els.push(a);
  }
  for (const l of layout.links) if (l.step) badge(l.step, l.mid[0], l.mid[1]);

  text(spec.title, X0, 48, 46);
  if (spec.subtitle) text(spec.subtitle, X0, 116, 21, { color: MUTED });
  let kx = X0;
  const used = DESIGN_KINDS.filter((k) => layout.boxes.some((b) => b.kind === k));
  for (const k of used) {
    const st = STYLE[k];
    els.push(base("rectangle", kx, 172, 20, 20, { bg: st.bg, stroke: st.stroke, dash: st.dash, round: false, rough: 0 }));
    const t = text(st.label, kx + 30, 172, 16, { color: MUTED });
    kx += 30 + t.width + 34;
  }

  if (layout.note && spec.numbers?.length) {
    const g = id("g");
    const { x, y, w, h } = layout.note;
    els.push(base("rectangle", x, y, w, h, { bg: "#fff9db", stroke: "#f59f00", groups: [g] }));
    text("Back of the envelope", x + 20, y + 20, 20, { groups: [g] });
    text(spec.numbers.join("\n"), x + 20, y + 62, 17, { color: MUTED, groups: [g] });
  }

  text("How it works", X0, 832, 22);
  for (const s of layout.steps) {
    badge(s.n, s.x + 15, s.y + 15);
    text(s.lines.join("\n"), s.x + 42, s.y + 2, 17, { color: MUTED });
  }
  text("Made with Reblet Notes", W - 60, 1030, 16, { align: "right", color: FAINT });

  // An invisible, locked frame so the drawing exports as exactly 16:9.
  els.unshift(base("rectangle", 0, 0, W, H, { stroke: "transparent", bg: "transparent", round: false, locked: true, rough: 0 }));
  return els;
}

// Searchable text for the notes page, like the editor keeps for any drawing.
export function designText(spec: DesignSpec) {
  return [spec.title, spec.subtitle, ...spec.boxes.flatMap((b) => [b.name, b.detail]), ...spec.steps].filter(Boolean).join("\n").slice(0, 20_000);
}
