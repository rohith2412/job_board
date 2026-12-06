// The blocks and marks a notes page can hold. Shared by the editor and the public page, so a shared page
// renders exactly what its owner wrote.
import { Node, mergeAttributes, type AnyExtension, type Extensions } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import { TableKit } from "@tiptap/extension-table";
import { Highlight } from "@tiptap/extension-highlight";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import { Typography } from "@tiptap/extension-typography";
import { Image } from "@tiptap/extension-image";
import { Youtube } from "@tiptap/extension-youtube";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { createLowlight } from "lowlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import python from "highlight.js/lib/languages/python";
import java from "highlight.js/lib/languages/java";
import cpp from "highlight.js/lib/languages/cpp";
import c from "highlight.js/lib/languages/c";
import csharp from "highlight.js/lib/languages/csharp";
import go from "highlight.js/lib/languages/go";
import rust from "highlight.js/lib/languages/rust";
import kotlin from "highlight.js/lib/languages/kotlin";
import swift from "highlight.js/lib/languages/swift";
import sql from "highlight.js/lib/languages/sql";
import bash from "highlight.js/lib/languages/bash";
import json from "highlight.js/lib/languages/json";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";
import markdown from "highlight.js/lib/languages/markdown";

// Languages offered for code blocks (value: label). "plaintext" means no highlighting.
export const CODE_LANGUAGES: [string, string][] = [
  ["plaintext", "Plain text"],
  ["javascript", "JavaScript"],
  ["typescript", "TypeScript"],
  ["python", "Python"],
  ["java", "Java"],
  ["cpp", "C++"],
  ["c", "C"],
  ["csharp", "C#"],
  ["go", "Go"],
  ["rust", "Rust"],
  ["kotlin", "Kotlin"],
  ["swift", "Swift"],
  ["sql", "SQL"],
  ["bash", "Shell"],
  ["json", "JSON"],
  ["css", "CSS"],
  ["xml", "HTML"],
  ["yaml", "YAML"],
  ["markdown", "Markdown"],
];

export const lowlight = createLowlight({ javascript, typescript, python, java, cpp, c, csharp, go, rust, kotlin, swift, sql, bash, json, css, xml, yaml, markdown });

// Notion's text and background colors, as CSS variables so they suit light and dark pages.
export const NOTE_COLORS = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"] as const;
export type NoteColor = (typeof NOTE_COLORS)[number];

// A highlighted box with an emoji, for tips and warnings.
export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "paragraph+",
  defining: true,
  addAttributes: () => ({
    icon: { default: "💡", parseHTML: (el) => el.getAttribute("data-icon") || "💡", renderHTML: (a) => ({ "data-icon": a.icon }) },
  }),
  parseHTML: () => [{ tag: 'div[data-type="callout"]' }],
  renderHTML: ({ node, HTMLAttributes }) => [
    "div",
    mergeAttributes(HTMLAttributes, { "data-type": "callout" }),
    ["span", { class: "callout-icon", contenteditable: "false" }, node.attrs.icon || "💡"],
    ["div", { class: "callout-body" }, 0],
  ],
});

// A link to a sub-page, shown as a row inside its parent page. The editor gives it a live view with the
// sub-page's current title; the public page maps it to a link.
export const PageLink = Node.create({
  name: "pageLink",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => ({
    id: { default: null, parseHTML: (el) => el.getAttribute("data-id"), renderHTML: (a) => ({ "data-id": a.id }) },
  }),
  parseHTML: () => [{ tag: 'div[data-type="page-link"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "page-link" })],
});

// An uploaded video, played in the page.
export const Video = Node.create({
  name: "video",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    src: { default: null },
    width: { default: null },
    height: { default: null },
  }),
  parseHTML: () => [{ tag: "video[src]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "div",
    { "data-type": "video" },
    ["video", mergeAttributes(HTMLAttributes, { controls: "true", preload: "metadata", playsinline: "true" })],
  ],
});

// A sketch made with Excalidraw: its shapes are kept in the page, the editor and shared pages draw a preview,
// and the editor opens a full canvas to change it. Not copied into HTML; it only round-trips as JSON.
export const Drawing = Node.create({
  name: "drawing",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => ({
    elements: { default: [], rendered: false },
  }),
  parseHTML: () => [{ tag: 'div[data-type="drawing"]' }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes, { "data-type": "drawing" })],
});

// What a drawing page holds: one drawing, so turning it back into a normal page keeps it as a block.
export const BOARD_DOC = { type: "doc", content: [{ type: "drawing", attrs: { elements: [] } }] };
export const boardDoc = (elements: unknown[]) => ({ type: "doc", content: [{ type: "drawing", attrs: { elements } }] });

// The editor passes its own interactive versions of sub-page links and code blocks.
export function noteExtensions(live: { pageLink?: AnyExtension; codeBlock?: AnyExtension; drawing?: AnyExtension } = {}): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      codeBlock: false,
      link: { openOnClick: true, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } },
    }),
    live.codeBlock ?? CodeBlockLowlight.configure({ lowlight, defaultLanguage: "plaintext", enableTabIndentation: true, tabSize: 2 }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Details.configure({ persist: true }),
    DetailsSummary,
    DetailsContent,
    TableKit.configure({ table: { resizable: true, cellMinWidth: 80 } }),
    Highlight.configure({ multicolor: true }),
    TextStyle,
    Color,
    Typography,
    Image.configure({ resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 80, directions: ["left", "right"] } }),
    Youtube.configure({ nocookie: true, modestBranding: true, rel: 0, width: 640, height: 360, HTMLAttributes: { class: "note-youtube" } }),
    Callout,
    live.pageLink ?? PageLink,
    live.drawing ?? Drawing,
    Video,
  ];
}
