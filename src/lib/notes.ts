import type { Types } from "mongoose";
import { NOTE_CONTENT_MAX_BYTES, NOTE_TEXT_MAX, NOTE_TITLE_MAX } from "@/models/Note";

// What the sidebar needs about each page: enough to draw the tree and the page's settings, without its content.
export type NoteSummary = {
  id: string;
  parent: string | null;
  title: string;
  icon: string;
  cover: string;
  order: number;
  favorite: boolean;
  fullWidth: boolean;
  font: "sans" | "serif" | "mono";
  smallText: boolean;
  board: boolean;
  shareId: string | null;
  createdAt: string;
  updatedAt: string;
  trashedAt: string | null;
};

export type NoteDoc = {
  _id: Types.ObjectId;
  parent: Types.ObjectId | null;
  title: string;
  icon: string;
  cover?: string;
  order: number;
  favorite?: boolean;
  fullWidth?: boolean;
  font?: "sans" | "serif" | "mono";
  smallText?: boolean;
  board?: boolean;
  shared?: boolean;
  shareId?: string;
  content?: unknown;
  text?: string;
  createdAt: Date;
  updatedAt: Date;
  trashedAt?: Date;
};

export const SUMMARY_FIELDS = "parent title icon cover order favorite fullWidth font smallText board shared shareId createdAt updatedAt trashedAt";

export function toSummary(n: NoteDoc): NoteSummary {
  return {
    id: String(n._id),
    parent: n.parent ? String(n.parent) : null,
    title: n.title,
    icon: n.icon,
    cover: n.cover ?? "",
    order: n.order,
    favorite: Boolean(n.favorite),
    fullWidth: Boolean(n.fullWidth),
    font: n.font ?? "sans",
    smallText: Boolean(n.smallText),
    board: Boolean(n.board),
    shareId: n.shared && n.shareId ? n.shareId : null,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
    trashedAt: n.trashedAt ? n.trashedAt.toISOString() : null,
  };
}

export function cleanTitle(v: unknown): string | null {
  if (typeof v !== "string") return null;
  return v.replace(/[\r\n]+/g, " ").slice(0, NOTE_TITLE_MAX);
}

// An emoji or nothing: short, and no letters, digits or markup.
export function cleanIcon(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s) return "";
  if (s.length > 16 || /[\p{L}\p{N}<>"'&]/u.test(s)) return null;
  return s;
}

// Covers and photos are uploads to Reblet's storage, or nothing.
export function cleanMediaUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  if (!v) return "";
  const base = process.env.CLOUDFLARE_R2_PUBLIC_URL;
  return base && v.startsWith(`${base}/notes/`) && !/["'<>\s]/.test(v) ? v : null;
}

// ---- Content -------------------------------------------------------------------------------------------

type JsonNode = { type?: unknown; text?: unknown; attrs?: unknown; marks?: unknown; content?: unknown };
type Attrs = Record<string, unknown>;

const NODES = new Set([
  "doc", "paragraph", "text", "heading", "bulletList", "orderedList", "listItem", "taskList", "taskItem", "blockquote",
  "codeBlock", "horizontalRule", "hardBreak", "details", "detailsSummary", "detailsContent", "table", "tableRow",
  "tableHeader", "tableCell", "image", "youtube", "callout", "pageLink", "video", "drawing",
]);
const MARKS = new Set(["bold", "italic", "underline", "strike", "code", "link", "highlight", "textStyle"]);
const COLOR = /^(#[0-9a-f]{3,8}|var\(--note-[a-z]+(-bg)?\))$/i;
const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?!\/))/i;
const YOUTUBE = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\/[\w\-/?=&%.]+$/i;
const OBJECT_ID = /^[a-f0-9]{24}$/i;

const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null);
const pick = (attrs: Attrs, keys: string[]) => Object.fromEntries(keys.filter((k) => attrs[k] !== undefined).map((k) => [k, attrs[k]]));

// Drawings keep shapes, arrows, lines, pen strokes, text and frames. Embedded web pages and pictures are left
// out, and so are element links, so a shared drawing can't carry a script link or a huge file.
const DRAW_TYPES = new Set(["rectangle", "diamond", "ellipse", "arrow", "line", "freedraw", "text", "frame"]);
const DRAW_MAX_ELEMENTS = 5000;
const BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// Plain JSON only: finite numbers, short strings, booleans, null, and shallow arrays or objects of them.
function plainJson(v: unknown, depth: number): unknown {
  if (v === null || typeof v === "boolean") return v;
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") return v.length <= 20_000 ? v : undefined;
  if (depth >= 4 || typeof v !== "object") return undefined;
  if (Array.isArray(v)) return v.length > 50_000 ? undefined : v.map((x) => plainJson(x, depth + 1)).filter((x) => x !== undefined);
  const out: Attrs = {};
  for (const [k, x] of Object.entries(v as Attrs)) {
    if (BAD_KEYS.has(k)) continue;
    const c = plainJson(x, depth + 1);
    if (c !== undefined) out[k] = c;
  }
  return out;
}

function cleanDrawing(v: unknown): Attrs[] | null {
  if (!Array.isArray(v) || v.length > DRAW_MAX_ELEMENTS) return null;
  const out: Attrs[] = [];
  for (const e of v) {
    if (!e || typeof e !== "object" || Array.isArray(e)) continue;
    const el = e as Attrs;
    if (typeof el.type !== "string" || !DRAW_TYPES.has(el.type) || el.isDeleted === true) continue;
    const c = plainJson(el, 0) as Attrs;
    delete c.link;
    delete c.customData;
    delete c.fileId;
    out.push(c);
  }
  return out;
}

// Keeps only attributes a block can safely carry; returns null to drop the block (a link or file that isn't allowed).
function cleanAttrs(type: string, a: Attrs): Attrs | null {
  switch (type) {
    case "heading":
      return { level: num(a.level, 1, 3) ?? 1 };
    case "orderedList":
      return { start: num(a.start, 0, 100_000) ?? 1, type: a.type === "a" || a.type === "i" || a.type === "A" || a.type === "I" ? a.type : null };
    case "taskItem":
      return { checked: a.checked === true };
    case "details":
      return { open: a.open === true };
    case "codeBlock":
      return { language: typeof a.language === "string" && /^[a-z0-9+#-]{1,20}$/i.test(a.language) ? a.language : "plaintext" };
    case "tableCell":
    case "tableHeader":
      return {
        colspan: num(a.colspan, 1, 50) ?? 1,
        rowspan: num(a.rowspan, 1, 200) ?? 1,
        colwidth: Array.isArray(a.colwidth) && a.colwidth.every((w) => num(w, 1, 4000) !== null) ? a.colwidth : null,
      };
    case "image":
      if (cleanMediaUrl(a.src) === null || !a.src) return null;
      return { src: a.src, alt: typeof a.alt === "string" ? a.alt.slice(0, 300) : null, title: null, width: num(a.width, 1, 6000), height: num(a.height, 1, 6000) };
    case "video":
      if (cleanMediaUrl(a.src) === null || !a.src) return null;
      return { src: a.src, width: num(a.width, 1, 8000), height: num(a.height, 1, 8000) };
    case "youtube":
      if (typeof a.src !== "string" || !YOUTUBE.test(a.src)) return null;
      return { src: a.src, start: num(a.start, 0, 100_000) ?? 0, width: num(a.width, 1, 4000) ?? 640, height: num(a.height, 1, 4000) ?? 360 };
    case "callout":
      return { icon: cleanIcon(a.icon) || "💡" };
    case "pageLink":
      return typeof a.id === "string" && OBJECT_ID.test(a.id) ? { id: a.id } : null;
    case "drawing": {
      const elements = cleanDrawing(a.elements ?? []);
      return elements ? { elements } : null;
    }
    default:
      return Object.keys(a).length ? pick(a, ["textAlign"]) : {};
  }
}

function cleanMarks(marks: unknown): unknown[] | undefined {
  if (!Array.isArray(marks)) return undefined;
  const out: unknown[] = [];
  for (const m of marks) {
    if (!m || typeof m !== "object") continue;
    const { type, attrs } = m as { type?: unknown; attrs?: Attrs };
    if (typeof type !== "string" || !MARKS.has(type)) continue;
    if (type === "link") {
      const href = attrs?.href;
      if (typeof href !== "string" || !SAFE_HREF.test(href) || href.length > 2000) continue;
      out.push({ type, attrs: { href, target: "_blank", rel: "noopener noreferrer nofollow", class: null, title: null } });
    } else if (type === "highlight" || type === "textStyle") {
      const color = attrs?.color;
      if (typeof color !== "string" || !COLOR.test(color)) continue;
      out.push({ type, attrs: { color } });
    } else out.push({ type });
  }
  return out.length ? out : undefined;
}

function cleanNode(node: unknown, depth: number): JsonNode | null {
  if (!node || typeof node !== "object" || depth > 40) return null;
  const n = node as JsonNode;
  if (typeof n.type !== "string" || !NODES.has(n.type)) return null;
  if (n.type === "text") {
    if (typeof n.text !== "string" || !n.text) return null;
    const marks = cleanMarks(n.marks);
    return marks ? { type: "text", text: n.text, marks } : { type: "text", text: n.text };
  }
  const attrs = cleanAttrs(n.type, n.attrs && typeof n.attrs === "object" ? (n.attrs as Attrs) : {});
  if (!attrs) return null;
  const out: JsonNode = { type: n.type };
  if (Object.keys(attrs).length) out.attrs = attrs;
  if (Array.isArray(n.content)) {
    const kids = n.content.map((c) => cleanNode(c, depth + 1)).filter((c): c is JsonNode => c !== null);
    if (kids.length) out.content = kids;
  }
  return out;
}

// The editor's document, cleaned to the blocks a page may hold, with its plain text (one line per block) for
// search. Null when it isn't a document or is over the size cap.
export function readContent(v: unknown): { content: unknown; text: string } | null {
  if (!v || typeof v !== "object" || (v as JsonNode).type !== "doc") return null;
  let size: number;
  try {
    size = Buffer.byteLength(JSON.stringify(v));
  } catch {
    return null;
  }
  if (size > NOTE_CONTENT_MAX_BYTES) return null;
  const doc = cleanNode(v, 0) ?? { type: "doc" };
  if (!doc.content) doc.content = [{ type: "paragraph" }];
  return { content: doc, text: plainText(doc) };
}

export function plainText(doc: unknown): string {
  const lines: string[] = [];
  let line = "";
  const walk = (node: JsonNode, depth: number) => {
    if (depth > 60) return;
    if (typeof node.text === "string") line += node.text;
    // Words written in a drawing are searchable too.
    if (node.type === "drawing" && node.attrs && typeof node.attrs === "object") {
      const els = (node.attrs as Attrs).elements;
      if (Array.isArray(els)) for (const el of els) if (el && typeof el === "object" && typeof (el as Attrs).text === "string" && ((el as Attrs).text as string).trim()) lines.push(((el as Attrs).text as string).trim());
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) if (child && typeof child === "object") walk(child as JsonNode, depth + 1);
    }
    if (node.type === "paragraph" || node.type === "heading" || node.type === "codeBlock" || node.type === "tableCell" || node.type === "tableHeader") {
      if (line.trim()) lines.push(line.trim());
      line = "";
    }
  };
  if (doc && typeof doc === "object") walk(doc as JsonNode, 0);
  if (line.trim()) lines.push(line.trim());
  return lines.join("\n").slice(0, NOTE_TEXT_MAX);
}
