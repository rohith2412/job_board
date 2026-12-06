"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Extension, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, ReactRenderer, type Editor, type NodeViewProps, type Range } from "@tiptap/react";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { PluginKey } from "@tiptap/pm/state";
import { CODE_LANGUAGES, Drawing, lowlight, PageLink } from "@/lib/notes-schema";
import { useNotes } from "./NotesContext";
import DrawingPreview from "./drawing/DrawingPreview";

// The canvas (and Excalidraw's styles) load only when a drawing is opened.
const DrawingCanvas = dynamic(() => import("./drawing/DrawingCanvas"), { ssr: false });

// ---- Sub-page links ------------------------------------------------------------------------------------

function PageLinkView({ node, selected }: NodeViewProps) {
  const { byId } = useNotes();
  const router = useRouter();
  const id = node.attrs.id as string | null;
  const page = id ? byId.get(id) : undefined;
  const gone = !page || Boolean(page.trashedAt);
  return (
    <NodeViewWrapper data-type="page-link" contentEditable={false}>
      <a
        href={id ? `/notes/${id}` : "#"}
        onClick={(e) => {
          e.preventDefault();
          if (id && !gone) router.push(`/notes/${id}`);
        }}
        className={`page-link ${gone ? "page-link-gone" : ""} ${selected ? "page-link-selected" : ""}`}
      >
        <span aria-hidden="true" className="page-link-icon">
          {page?.icon || "📄"}
        </span>
        <span className="page-link-title">{gone ? "Deleted page" : page.title || "Untitled"}</span>
      </a>
    </NodeViewWrapper>
  );
}

export const LivePageLink = PageLink.extend({
  addNodeView: () => ReactNodeViewRenderer(PageLinkView),
});

// ---- Code blocks with a language picker and copy button ------------------------------------------------

function CodeBlockView({ node, updateAttributes, editor }: NodeViewProps) {
  const [copied, setCopied] = useState(false);
  const language = (node.attrs.language as string) || "plaintext";
  return (
    <NodeViewWrapper className="code-block">
      <div className="code-block-bar" contentEditable={false}>
        <select
          value={language}
          disabled={!editor.isEditable}
          onChange={(e) => updateAttributes({ language: e.target.value })}
          aria-label="Code language"
          className="code-block-lang"
        >
          {CODE_LANGUAGES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="code-block-copy"
          onClick={() => {
            navigator.clipboard
              ?.writeText(node.textContent)
              .then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              })
              .catch(() => {});
          }}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <NodeViewContent<"code"> as="code" className={`hljs language-${language}`} />
      </pre>
    </NodeViewWrapper>
  );
}

export const LiveCodeBlock = CodeBlockLowlight.extend({
  addNodeView: () => ReactNodeViewRenderer(CodeBlockView),
}).configure({ lowlight, defaultLanguage: "plaintext", enableTabIndentation: true, tabSize: 2 });

// ---- Drawings (Excalidraw) -----------------------------------------------------------------------------

// Phones and tablets: a finger on a live canvas would draw instead of scrolling the page.
const touchFirst = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

// A drawing in the page. With a mouse or trackpad it's a live canvas you draw on right there, once it scrolls
// near the screen; on touch screens it's a picture until you tap "Draw here". Either way it can go full screen.
function DrawingView({ node, editor, updateAttributes, selected }: NodeViewProps) {
  const editable = editor.isEditable;
  const [touch] = useState(touchFirst);
  const [fresh] = useState(() => node.attrs.fresh === true);
  const [near, setNear] = useState(fresh);
  const [active, setActive] = useState(fresh);
  const [full, setFull] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const elements = node.attrs.elements as unknown;
  const empty = !Array.isArray(elements) || elements.length === 0;
  const live = editable && !full && (touch ? active : near);

  // The "just added" mark has done its job once the block is on screen.
  useEffect(() => {
    if (node.attrs.fresh) updateAttributes({ fresh: null });
    // Only on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Canvases load as they come near the screen, so a page with many drawings stays quick.
  useEffect(() => {
    const el = wrap.current;
    if (!el || touch || !editable) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [touch, editable]);

  const save = (els: unknown[]) => updateAttributes({ elements: els });

  return (
    <NodeViewWrapper data-type="drawing" contentEditable={false} ref={wrap}>
      {live ? (
        <DrawingCanvas mode="inline" elements={elements} readOnly={false} autoFocus={fresh} onChange={save} onToggleFull={() => setFull(true)} onDone={touch ? () => setActive(false) : undefined} />
      ) : (
        <div className={`drawing-card ${selected ? "is-selected" : ""}`}>
          <button type="button" onClick={() => (editable && touch ? setActive(true) : setFull(true))} className="drawing-open" aria-label={editable ? "Draw here" : "Open drawing"}>
            {empty ? (
              <span className="drawing-empty">
                <span className="drawing-empty-icon" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                  </svg>
                </span>
                {editable ? (touch ? "Tap to draw" : "Loading canvas…") : "Empty drawing"}
              </span>
            ) : (
              <DrawingPreview elements={elements} />
            )}
          </button>
          <span className="drawing-actions">
            {editable && touch && !empty && (
              <button type="button" onClick={() => setActive(true)} className="drawing-edit">
                Draw here
              </button>
            )}
            <button type="button" onClick={() => setFull(true)} className="drawing-edit" aria-label="Full screen" title="Full screen">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              </svg>
            </button>
          </span>
        </div>
      )}
      {full && <DrawingCanvas mode="full" elements={elements} readOnly={!editable} onChange={save} onToggleFull={() => setFull(false)} onDone={() => setFull(false)} />}
    </NodeViewWrapper>
  );
}

export const LiveDrawing = Drawing.extend({
  // Blocks move with the handle beside them; a draggable block would grab pen strokes instead.
  draggable: false,
  addAttributes() {
    return { ...this.parent?.(), fresh: { default: null, rendered: false } };
  },
  addNodeView: () =>
    ReactNodeViewRenderer(DrawingView, {
      // Everything inside the live canvas belongs to Excalidraw, not the text editor.
      stopEvent: ({ event }) => Boolean((event.target as Element | null)?.closest?.(".drawing-live, .drawing-actions, .drawing-open")),
    }),
});

// ---- The "/" menu --------------------------------------------------------------------------------------

// Blocks that need the page (making a sub-page, picking a file, asking for a link) are handed to it as an event.
export const NOTE_ACTION_EVENT = "rb:notes-action";
// "/draw" on an empty page asks the page to turn into a drawing page.
export const MAKE_DRAWING_PAGE_EVENT = "rb:notes-make-drawing-page";
export type NoteAction = "page" | "image" | "video" | "youtube" | "ai";
export type NoteActionDetail = { editor: Editor; range: Range; action: NoteAction };

type Command = {
  title: string;
  hint: string;
  icon: string;
  keywords: string[];
  group: "AI" | "Basic blocks" | "Media" | "Advanced";
  run: (editor: Editor, range: Range) => void;
};

const block = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range);
const ask = (action: NoteAction) => (editor: Editor, range: Range) =>
  window.dispatchEvent(new CustomEvent<NoteActionDetail>(NOTE_ACTION_EVENT, { detail: { editor, range, action } }));

const COMMANDS: Command[] = [
  { group: "AI", title: "Ask AI", hint: "Write, continue or summarize", icon: "✦", keywords: ["ai", "write", "continue", "summarize", "gpt"], run: ask("ai") },
  { group: "Basic blocks", title: "Text", hint: "Just start writing", icon: "Aa", keywords: ["paragraph", "plain"], run: (e, r) => block(e, r).setParagraph().run() },
  { group: "Basic blocks", title: "Page", hint: "A page inside this page", icon: "📄", keywords: ["subpage", "new", "doc"], run: ask("page") },
  { group: "Basic blocks", title: "To-do list", hint: "Track tasks with checkboxes", icon: "☑", keywords: ["todo", "task", "checkbox", "check"], run: (e, r) => block(e, r).toggleTaskList().run() },
  { group: "Basic blocks", title: "Heading 1", hint: "Big section heading", icon: "H1", keywords: ["h1", "title"], run: (e, r) => block(e, r).setNode("heading", { level: 1 }).run() },
  { group: "Basic blocks", title: "Heading 2", hint: "Medium section heading", icon: "H2", keywords: ["h2", "subtitle"], run: (e, r) => block(e, r).setNode("heading", { level: 2 }).run() },
  { group: "Basic blocks", title: "Heading 3", hint: "Small section heading", icon: "H3", keywords: ["h3"], run: (e, r) => block(e, r).setNode("heading", { level: 3 }).run() },
  { group: "Basic blocks", title: "Bulleted list", hint: "A simple list", icon: "•", keywords: ["bullet", "unordered", "ul"], run: (e, r) => block(e, r).toggleBulletList().run() },
  { group: "Basic blocks", title: "Numbered list", hint: "A list with numbers", icon: "1.", keywords: ["ordered", "number", "ol"], run: (e, r) => block(e, r).toggleOrderedList().run() },
  { group: "Basic blocks", title: "Toggle list", hint: "Hide content inside", icon: "▸", keywords: ["toggle", "collapse", "details", "dropdown"], run: (e, r) => block(e, r).setDetails().run() },
  { group: "Basic blocks", title: "Quote", hint: "Capture a quote", icon: "❝", keywords: ["blockquote", "citation"], run: (e, r) => block(e, r).toggleBlockquote().run() },
  { group: "Basic blocks", title: "Callout", hint: "Make writing stand out", icon: "💡", keywords: ["note", "tip", "info", "warning"], run: (e, r) => block(e, r).wrapIn("callout").run() },
  { group: "Basic blocks", title: "Divider", hint: "Separate sections", icon: "—", keywords: ["hr", "line", "separator"], run: (e, r) => block(e, r).setHorizontalRule().run() },
  { group: "Media", title: "Image", hint: "Upload a photo", icon: "🖼", keywords: ["photo", "picture", "img", "upload"], run: ask("image") },
  { group: "Media", title: "Video", hint: "Upload a video", icon: "🎬", keywords: ["movie", "clip", "mp4", "upload"], run: ask("video") },
  {
    group: "Media",
    title: "Drawing",
    hint: "Sketch, diagram or whiteboard",
    icon: "✏️",
    keywords: ["draw", "sketch", "excalidraw", "whiteboard", "diagram", "flowchart", "canvas", "doodle"],
    run: (e, r) => {
      // On an empty page the whole page becomes the drawing; otherwise it goes in as a block.
      let empty = true;
      e.state.doc.forEach((n) => {
        if (n.type.name !== "paragraph") empty = false;
      });
      if (empty && e.state.doc.textContent.trim() === e.state.doc.textBetween(r.from, r.to).trim()) {
        e.chain().focus().deleteRange(r).run();
        window.dispatchEvent(new CustomEvent(MAKE_DRAWING_PAGE_EVENT));
        return;
      }
      block(e, r).insertContent({ type: "drawing", attrs: { elements: [], fresh: true } }).run();
    },
  },
  { group: "Media", title: "YouTube", hint: "Embed a YouTube video", icon: "▶", keywords: ["embed", "youtube", "yt"], run: ask("youtube") },
  { group: "Advanced", title: "Table", hint: "Rows and columns", icon: "▦", keywords: ["grid", "spreadsheet", "columns"], run: (e, r) => block(e, r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { group: "Advanced", title: "Code", hint: "Code with highlighting", icon: "</>", keywords: ["snippet", "pre", "program"], run: (e, r) => block(e, r).toggleCodeBlock().run() },
  {
    group: "Advanced",
    title: "Today's date",
    hint: "Insert the date",
    icon: "📅",
    keywords: ["date", "today", "now"],
    run: (e, r) => block(e, r).insertContent(new Date().toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric", year: "numeric" })).run(),
  },
];

function matches(c: Command, query: string) {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  return c.title.toLowerCase().includes(q) || c.keywords.some((k) => k.startsWith(q));
}

type MenuHandle = { onKeyDown: (event: KeyboardEvent) => boolean };

const SlashMenu = forwardRef<MenuHandle, SuggestionProps<Command, Command>>(function SlashMenu({ items, command }, ref) {
  const [selected, setSelected] = useState(0);
  const [prevItems, setPrevItems] = useState(items);
  if (prevItems !== items) {
    setPrevItems(items);
    setSelected(0);
  }

  useImperativeHandle(ref, () => ({
    onKeyDown: (event) => {
      if (!items.length) return false;
      if (event.key === "ArrowDown") {
        setSelected((s) => (s + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        setSelected((s) => (s - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        command(items[selected]);
        return true;
      }
      return false;
    },
  }));

  if (!items.length) {
    return <div className="slash-menu px-3 py-2 text-sm text-gray-500 dark:text-zinc-400">No results</div>;
  }
  return (
    <div className="slash-menu" role="listbox" aria-label="Insert a block">
      {items.map((item, i) => (
        <div key={item.title}>
          {(i === 0 || items[i - 1].group !== item.group) && <div className="px-2.5 pb-1 pt-2.5 text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400 dark:text-zinc-500">{item.group}</div>}
          <button
            type="button"
            role="option"
            aria-selected={i === selected}
            ref={(el) => {
              if (i === selected) el?.scrollIntoView({ block: "nearest" });
            }}
            onMouseEnter={() => setSelected(i)}
            onMouseDown={(e) => {
              e.preventDefault();
              command(item);
            }}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-left ${i === selected ? "bg-gray-100 dark:bg-white/[0.08]" : ""}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent bg-gray-100 text-[13px] font-bold text-gray-700 dark:border-transparent dark:bg-white/10 dark:text-zinc-200">
              {item.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold text-gray-900 dark:text-zinc-100">{item.title}</span>
              <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">{item.hint}</span>
            </span>
          </button>
        </div>
      ))}
    </div>
  );
});

// Places the menu under the cursor, or above it when there isn't room below.
function place(el: HTMLElement, rect: DOMRect | null | undefined) {
  if (!rect) return;
  const height = el.offsetHeight || 340;
  const below = rect.bottom + 6 + height < window.innerHeight;
  el.style.top = `${window.scrollY + (below ? rect.bottom + 6 : rect.top - height - 6)}px`;
  el.style.left = `${window.scrollX + Math.max(8, Math.min(rect.left, window.innerWidth - el.offsetWidth - 8))}px`;
}

// Typing "/" opens a menu of blocks to insert, filtered as you type.
export const SlashCommand = Extension.create({
  name: "slashCommand",
  addProseMirrorPlugins() {
    return [
      Suggestion<Command, Command>({
        editor: this.editor,
        pluginKey: new PluginKey("slashCommand"),
        char: "/",
        allowSpaces: false,
        // Not inside code, where "/" is just a character.
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => COMMANDS.filter((c) => matches(c, query)),
        command: ({ editor, range, props }) => props.run(editor, range),
        render: () => {
          let renderer: ReactRenderer<MenuHandle, SuggestionProps<Command, Command>> | null = null;
          const close = () => {
            renderer?.element.remove();
            renderer?.destroy();
            renderer = null;
          };
          return {
            onStart: (props) => {
              renderer = new ReactRenderer(SlashMenu, { props, editor: props.editor });
              const el = renderer.element;
              el.style.position = "absolute";
              el.style.zIndex = "60";
              document.body.appendChild(el);
              requestAnimationFrame(() => place(el, props.clientRect?.()));
            },
            onUpdate: (props) => {
              renderer?.updateProps(props);
              const el = renderer?.element;
              if (el) requestAnimationFrame(() => place(el, props.clientRect?.()));
            },
            onKeyDown: ({ event }) => {
              if (event.key === "Escape") {
                close();
                return true;
              }
              return renderer?.ref?.onKeyDown(event) ?? false;
            },
            onExit: close,
          };
        },
      }),
    ];
  },
});
