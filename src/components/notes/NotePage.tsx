"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Editor, JSONContent, Range } from "@tiptap/react";
import type { NoteSummary } from "@/lib/notes";
import { useNotes } from "./NotesContext";
import NoteEditor from "./NoteEditor";
import SharePanel from "./SharePanel";
import PageRail, { headingsOf, type Heading } from "./PageRail";
import { toMarkdown } from "./markdown";
import { PageGlyph } from "./NotesSidebar";

const PageGlyphBoard = () => <PageGlyph size={18} board />;
import { uploadPhoto, pickFile } from "./uploads";
import { BOARD_DOC, boardDoc } from "@/lib/notes-schema";
import { MAKE_DRAWING_PAGE_EVENT } from "./extensions";

// Excalidraw (and its styles) load only for drawing pages.
const DrawingCanvas = dynamic(() => import("./drawing/DrawingCanvas"), { ssr: false });

// A drawing page's shapes: the first drawing in its document.
function boardElements(doc: JSONContent | null | undefined): unknown[] {
  const d = doc?.content?.find((n) => n.type === "drawing");
  return Array.isArray(d?.attrs?.elements) ? (d.attrs.elements as unknown[]) : [];
}

const EMOJIS =
  "📝 📄 📌 ✅ 💡 🚀 🎯 📚 🧠 💼 🗂️ 📅 ⭐ 🔥 ❤️ 🌱 ✨ 🛠️ 💻 🎓 📈 🧪 🎨 🎵 ✈️ 🏠 🍕 ☕ 🐛 🔒 📦 🧾 💬 🏆 ⚡ 🌍 📷 🎮 🤝 🗒️ 📊 🧩 🗓️ 💰 🏋️ 🎬 📖 🧭 🔖 🪴".split(" ");

// Pages opened this visit, so going back to one shows it at once, with the version of each that this tab has.
const contentCache = new Map<string, JSONContent | null>();
const revCache = new Map<string, number>();
// This tab, so the server can tell its saves from another tab's.
const TAB = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

type SaveState = "saved" | "saving" | "unsaved" | "error";

// Collects edits and sends them a moment after typing stops; whatever is left is sent when leaving the page.
function useAutosave(id: string, onSaved: () => void, onConflict: () => void) {
  const pending = useRef<Record<string, unknown>>({});
  const onConflictRef = useRef(onConflict);
  const timer = useRef<number | null>(null);
  const [state, setState] = useState<SaveState>("saved");
  const [error, setError] = useState("");
  const onSavedRef = useRef(onSaved);
  useLayoutEffect(() => {
    onSavedRef.current = onSaved;
    onConflictRef.current = onConflict;
  });

  const flush = useCallback(
    (leaving = false) => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
      const body = pending.current;
      if (!Object.keys(body).length) return Promise.resolve();
      pending.current = {};
      if (!leaving) setState("saving");
      // Content goes with the version it was written on top of.
      const rev = revCache.get(id);
      const send = "content" in body && rev !== undefined ? { ...body, rev, tab: TAB } : body;
      return fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(send),
        keepalive: leaving,
      })
        .then(async (r) => {
          if (leaving) return;
          const d = await r.json().catch(() => null);
          if (r.status === 409) {
            // Another tab saved newer work; this tab's older copy is dropped and the page reloads.
            const { content: _dropped, ...rest } = pending.current;
            void _dropped;
            pending.current = rest;
            setState("saved");
            onConflictRef.current();
            return;
          }
          if (!r.ok) throw new Error(d?.error || "Couldn't save");
          if (typeof d?.rev === "number") revCache.set(id, d.rev);
          // Newer edits may have arrived while this one was saving.
          setState(Object.keys(pending.current).length ? "unsaved" : "saved");
          setError("");
          onSavedRef.current();
        })
        .catch((e) => {
          if (leaving) return;
          // Keep the edits so the next change (or leaving) tries again.
          pending.current = { ...body, ...pending.current };
          setState("error");
          setError(e instanceof Error ? e.message : "Couldn't save");
        });
    },
    [id]
  );

  const queue = useCallback(
    (patch: Record<string, unknown>) => {
      pending.current = { ...pending.current, ...patch };
      setState("unsaved");
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => flush(), 600);
    },
    [flush]
  );

  useEffect(() => {
    const onLeave = () => flush(true);
    const onHide = () => document.visibilityState === "hidden" && flush(true);
    window.addEventListener("pagehide", onLeave);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      document.removeEventListener("visibilitychange", onHide);
      flush(true);
    };
  }, [flush]);

  return { state, error, queue, flush };
}

function useOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function SaveStatus({ state, error }: { state: SaveState; error: string }) {
  const text = { saved: "Saved", saving: "Saving…", unsaved: "Editing…", error: error || "Couldn't save" }[state];
  return (
    <span className={`mr-1 hidden items-center gap-1.5 text-[13px] sm:flex ${state === "error" ? "text-red-600 dark:text-red-400" : "text-gray-400 dark:text-zinc-500"}`} aria-live="polite">
      {state === "saved" && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12l5 5L20 7" />
        </svg>
      )}
      {text}
    </span>
  );
}

function IconPicker({ onPick, onClose, hasIcon }: { onPick: (icon: string) => void; onClose: () => void; hasIcon: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, true, onClose);
  return (
    <div ref={ref} className="note-popover left-0 top-full mt-2 w-[308px] p-2">
      <div className="flex items-center justify-between px-1 pb-1.5">
        <span className="text-xs font-medium text-gray-500 dark:text-zinc-400">Icon</span>
        <span className="flex gap-1">
          <button type="button" onClick={() => onPick(EMOJIS[Math.floor(Math.random() * EMOJIS.length)])} className="cursor-pointer rounded-full px-2.5 py-1 text-xs text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10">
            Random
          </button>
          {hasIcon && (
            <button type="button" onClick={() => onPick("")} className="cursor-pointer rounded-full px-2.5 py-1 text-xs text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10">
              Remove
            </button>
          )}
        </span>
      </div>
      <div className="grid grid-cols-8 gap-0.5">
        {EMOJIS.map((e) => (
          <button key={e} type="button" onClick={() => onPick(e)} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-xl transition-transform hover:scale-110 hover:bg-gray-100 dark:hover:bg-white/10">
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

// Every page except this one and the pages inside it, to move this page under.
function MovePicker({ note, onClose }: { note: NoteSummary; onClose: () => void }) {
  const { notes, move, ancestorsOf, say } = useNotes();
  const [q, setQ] = useState("");
  const blocked = useMemo(() => {
    const out = new Set([note.id]);
    for (const n of notes ?? []) if (ancestorsOf(n.id).some((a) => a.id === note.id)) out.add(n.id);
    return out;
  }, [notes, note.id, ancestorsOf]);
  const options = (notes ?? []).filter((n) => !n.trashedAt && !blocked.has(n.id) && (n.title || "Untitled").toLowerCase().includes(q.toLowerCase())).slice(0, 40);
  async function to(parent: string | null) {
    onClose();
    if ((await move(note.id, parent)) === null) say("Page moved");
  }
  return (
    <div className="p-1">
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Move to…" aria-label="Find a page to move to" className="mb-1 h-9 w-full rounded-full bg-gray-100 px-2 text-sm outline-none dark:bg-white/[0.06]" />
      <div className="max-h-64 overflow-y-auto">
        {note.parent && (
          <button type="button" onClick={() => to(null)} className="note-menu-item">
            <span aria-hidden="true">🏠</span> Top level
          </button>
        )}
        {options.map((n) => (
          <button key={n.id} type="button" onClick={() => to(n.id)} disabled={n.id === note.parent} className="note-menu-item disabled:opacity-50">
            <span aria-hidden="true">{n.icon || "📄"}</span>
            <span className="truncate">{n.title || "Untitled"}</span>
          </button>
        ))}
        {!options.length && <p className="px-2 py-2 text-xs text-gray-400">No pages</p>}
      </div>
    </div>
  );
}

function Toggle({ on }: { on: boolean }) {
  return (
    <span className={`relative ml-auto h-4 w-7 shrink-0 rounded-full transition-colors ${on ? "bg-[#1d9bf0]" : "bg-gray-300 dark:bg-zinc-600"}`} aria-hidden="true">
      <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-[left] ${on ? "left-[14px]" : "left-0.5"}`} />
    </span>
  );
}

function PageMenu({ note, words, onClose, onDuplicate, onTrash, onExport, onBoard }: {
  note: NoteSummary;
  words: number;
  onClose: () => void;
  onDuplicate: () => void;
  onTrash: () => void;
  onExport: () => void;
  // Turns an empty page into a drawing page (or a drawing page back into a written one); null when it can't.
  onBoard: (() => void) | null;
}) {
  const { update } = useNotes();
  const ref = useRef<HTMLDivElement>(null);
  const [moving, setMoving] = useState(false);
  useOutside(ref, true, onClose);

  return (
    <div ref={ref} className="note-popover right-0 top-full mt-2 w-72" role="menu">
      {moving ? (
        <MovePicker note={note} onClose={onClose} />
      ) : (
        <div className="p-1.5">
          {!note.board && (
          <>
          <div className="grid grid-cols-3 gap-1.5 p-1">
            {(
              [
                ["sans", "Default", "note-font-sans"],
                ["serif", "Serif", "note-font-serif"],
                ["mono", "Mono", "note-font-mono"],
              ] as const
            ).map(([font, label, cls]) => (
              <button
                key={font}
                type="button"
                onClick={() => update(note.id, { font })}
                aria-pressed={note.font === font}
                className={`flex cursor-pointer flex-col items-center rounded-xl border py-2 transition-colors ${
                  note.font === font ? "border-[#1d9bf0] bg-[#1d9bf0]/[0.06] text-[#1d9bf0]" : "border-transparent text-gray-700 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
                }`}
              >
                <span className={`text-xl ${cls}`}>Ag</span>
                <span className="text-[11px] text-gray-500 dark:text-zinc-400">{label}</span>
              </button>
            ))}
          </div>
          <div className="my-1 h-px bg-gray-100 dark:bg-zinc-800" />
          <button type="button" role="menuitemcheckbox" aria-checked={note.smallText} onClick={() => update(note.id, { smallText: !note.smallText })} className="note-menu-item">
            Small text <Toggle on={note.smallText} />
          </button>
          <button type="button" role="menuitemcheckbox" aria-checked={note.fullWidth} onClick={() => update(note.id, { fullWidth: !note.fullWidth })} className="note-menu-item">
            Full width <Toggle on={note.fullWidth} />
          </button>
          </>
          )}
          <div className="my-1 h-px bg-gray-100 dark:bg-zinc-800" />
          <button type="button" role="menuitem" onClick={() => update(note.id, { favorite: !note.favorite }).then(onClose)} className="note-menu-item">
            <span className="w-4 text-center" aria-hidden="true">
              {note.favorite ? "★" : "☆"}
            </span>
            {note.favorite ? "Remove from favorites" : "Add to favorites"}
          </button>
          {onBoard && (
            <button type="button" role="menuitem" onClick={onBoard} className="note-menu-item">
              <span className="w-4 text-center" aria-hidden="true">
                {note.board ? "¶" : "✎"}
              </span>
              {note.board ? "Turn into a written page" : "Turn into a drawing"}
            </button>
          )}
          <button type="button" role="menuitem" onClick={onDuplicate} className="note-menu-item">
            <span className="w-4 text-center" aria-hidden="true">
              ⧉
            </span>
            Duplicate
          </button>
          <button type="button" role="menuitem" onClick={() => setMoving(true)} className="note-menu-item">
            <span className="w-4 text-center" aria-hidden="true">
              ↪
            </span>
            Move to
          </button>
          <button type="button" role="menuitem" onClick={onExport} className="note-menu-item">
            <span className="w-4 text-center" aria-hidden="true">
              ⤓
            </span>
            Export as Markdown
          </button>
          <button type="button" role="menuitem" onClick={onTrash} className="note-menu-item text-red-600 dark:text-red-400">
            <span className="w-4 text-center" aria-hidden="true">
              🗑
            </span>
            Move to trash
          </button>
          <div className="my-1 h-px bg-gray-100 dark:bg-zinc-800" />
          <p className="px-2 pb-1.5 pt-1 text-[11px] leading-relaxed text-gray-400 dark:text-zinc-500">
            {words.toLocaleString()} {words === 1 ? "word" : "words"}
            <br />
            Edited {timeAgo(note.updatedAt)} · Created {new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
          </p>
        </div>
      )}
    </div>
  );
}

function Breadcrumbs({ note }: { note: NoteSummary }) {
  const { ancestorsOf } = useNotes();
  const trail = [...ancestorsOf(note.id), note];
  const shown = trail.length > 3 ? [trail[0], null, ...trail.slice(-2)] : trail;
  return (
    <nav aria-label="Page path" className="flex min-w-0 items-center gap-0.5 text-[15px] text-gray-500 dark:text-zinc-400">
      {shown.map((n, i) => (
        <span key={n?.id ?? "more"} className="flex min-w-0 items-center gap-0.5">
          {i > 0 && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-gray-300 dark:text-zinc-600" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          )}
          {n ? (
            <Link
              href={`/notes/${n.id}`}
              className={`flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors hover:bg-gray-100 dark:hover:bg-white/[0.08] ${n.id === note.id ? "font-bold text-gray-900 dark:text-white" : ""}`}
            >
              {n.icon && <span aria-hidden="true">{n.icon}</span>}
              <span className="max-w-[180px] truncate">{n.title || "Untitled"}</span>
            </Link>
          ) : (
            <span className="px-1">…</span>
          )}
        </span>
      ))}
    </nav>
  );
}

const iconButton =
  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white";

// One page: cover, icon, title and content, saved as you type.
export default function NotePage({ id }: { id: string }) {
  const router = useRouter();
  const { notes, byId, patchLocal, create, update, trash, restore, destroy, announce, say } = useNotes();
  const note = byId.get(id);
  const [content, setContent] = useState<JSONContent | null | undefined>(() => (contentCache.has(id) ? contentCache.get(id) : undefined));
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState(note?.title ?? "");
  const [open, setOpen] = useState<"icon" | "share" | "menu" | null>(null);
  const [words, setWords] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const reloadContent = useCallback(() => {
    fetch(`/api/notes/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { content: JSONContent | null; rev?: number } | null) => {
        if (!d) return;
        contentCache.set(id, d.content);
        revCache.set(id, d.rev ?? 0);
        setContent(d.content);
        setEditorKey((k) => k + 1);
        say("This page was changed in another tab, so it now shows the latest version.");
      })
      .catch(() => {});
  }, [id, say]);
  const { state, error, queue, flush } = useAutosave(id, announce, reloadContent);
  const editorRef = useRef<Editor | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const close = useCallback(() => setOpen(null), []);

  // The title comes from the sidebar's list until this page has been loaded.
  const [titleSeeded, setTitleSeeded] = useState(Boolean(note));
  if (!titleSeeded && note) {
    setTitleSeeded(true);
    setTitle(note.title);
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/notes/${id}`, { cache: "no-store" })
      .then((r) => {
        if (r.status === 404) {
          if (!cancelled) setMissing(true);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((d: { note: NoteSummary; content: JSONContent | null; rev?: number } | null) => {
        if (cancelled || !d) return;
        // Only the first load fills the editor; later edits here are newer than what the server sent.
        if (!contentCache.has(id)) {
          contentCache.set(id, d.content);
          revCache.set(id, d.rev ?? 0);
          setContent(d.content);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id]);

  // The browser tab shows the page's name.
  useEffect(() => {
    document.title = `${note?.icon ? `${note.icon} ` : ""}${title || "Untitled"} | Reblet Notes`;
  }, [title, note?.icon]);

  // A new page starts with the cursor in its title.
  const fresh = Boolean(note && !note.title && content === null);
  useEffect(() => {
    if (fresh) titleRef.current?.focus();
  }, [fresh]);

  // The title box grows with its text.
  useLayoutEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [title, content, note?.font, note?.fullWidth, note?.smallText]);

  // The outline and word count beside the page follow the text a moment after typing stops.
  const [outline, setOutline] = useState<{ headings: Heading[]; words: number | null } | null>(null);
  const outlineTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (outlineTimer.current) window.clearTimeout(outlineTimer.current);
  }, []);
  const onChange = useCallback(
    (doc: JSONContent) => {
      contentCache.set(id, doc);
      queue({ content: doc });
      if (outlineTimer.current) window.clearTimeout(outlineTimer.current);
      outlineTimer.current = window.setTimeout(() => {
        const counter = (editorRef.current?.storage as { characterCount?: { words: () => number } } | undefined)?.characterCount;
        setOutline({ headings: headingsOf(doc), words: counter?.words() ?? null });
      }, 400);
    },
    [id, queue]
  );

  // "/page" makes a sub-page, links it here and opens it.
  const onNewPage = useCallback(
    async (editor: Editor, range: Range) => {
      editor.chain().focus().deleteRange(range).run();
      const at = editor.state.selection.from;
      const page = await create({ parent: id });
      if (!page || editor.isDestroyed) return;
      editor.chain().insertContentAt(at, { type: "pageLink", attrs: { id: page.id } }).run();
      contentCache.set(id, editor.getJSON());
      await flush();
      router.push(`/notes/${page.id}`);
    },
    [create, flush, id, router]
  );

  function changeTitle(v: string) {
    const clean = v.replace(/[\r\n]+/g, " ");
    setTitle(clean);
    patchLocal(id, { title: clean });
    queue({ title: clean });
  }

  async function setCover() {
    const file = await pickFile("image/*");
    if (!file) return;
    setCoverBusy(true);
    try {
      const photo = await uploadPhoto(file);
      await update(id, { cover: photo.url });
    } catch (e) {
      say(e instanceof Error ? e.message : "Couldn't upload the cover");
    } finally {
      setCoverBusy(false);
    }
  }

  async function duplicate() {
    setOpen(null);
    await flush();
    const doc = editorRef.current?.getJSON() ?? content ?? undefined;
    // Sub-page links would point at the original's sub-pages, so the copy leaves them out.
    const strip = (n: JSONContent): JSONContent => ({ ...n, content: n.content?.filter((c) => c.type !== "pageLink").map(strip) });
    const copy = await create({ parent: note?.parent ?? null, title: `${title || "Untitled"} (copy)`, icon: note?.icon, cover: note?.cover, content: doc ? strip(doc) : undefined });
    if (copy) router.push(`/notes/${copy.id}`);
  }

  async function moveToTrash() {
    setOpen(null);
    await flush();
    if (note && (await trash(id))) router.push(note.parent ? `/notes/${note.parent}` : "/notes");
  }

  function exportMarkdown() {
    setOpen(null);
    const md = toMarkdown(title, editorRef.current?.getJSON() ?? content ?? null, (pid) => byId.get(pid)?.title || "Untitled");
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "Untitled").replace(/[\\/:*?"<>|]+/g, "").slice(0, 80) || "Untitled"}.md`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Drawing pages: the canvas fills the page, and full screen takes it over the whole window.
  const board = note?.board === true;
  const [boardFull, setBoardFull] = useState(false);
  const onBoardChange = useCallback(
    (els: unknown[]) => {
      const doc = boardDoc(els) as JSONContent;
      setContent(doc);
      contentCache.set(id, doc);
      queue({ content: doc });
    },
    [id, queue]
  );

  async function switchKind() {
    setOpen(null);
    if (!note) return;
    if (!board) {
      // Only a page with nothing but (at most) one drawing turns into a drawing page, so nothing written is lost.
      const current = editorRef.current?.getJSON() ?? content;
      const els = boardElements(current);
      const doc = (els.length ? boardDoc(els) : BOARD_DOC) as JSONContent;
      setContent(doc);
      contentCache.set(id, doc);
      queue({ content: doc });
      await flush();
    }
    // A drawing page turned back keeps its drawing as a block in the page.
    await update(id, { board: !board });
  }
  const [pageEmpty, setPageEmpty] = useState(false);
  const switchRef = useRef(switchKind);
  useEffect(() => {
    switchRef.current = switchKind;
  });
  useEffect(() => {
    const onMake = () => switchRef.current();
    window.addEventListener(MAKE_DRAWING_PAGE_EVENT, onMake);
    return () => window.removeEventListener(MAKE_DRAWING_PAGE_EVENT, onMake);
  }, []);

  function openMenu() {
    if (open === "menu") return setOpen(null);
    const counter = (editorRef.current?.storage as { characterCount?: { words: () => number } } | undefined)?.characterCount;
    setWords(counter?.words() ?? 0);
    // Empty, or holding just one drawing.
    const doc = editorRef.current?.getJSON() ?? content;
    const blocks = doc?.content ?? [];
    setPageEmpty(!board && blocks.filter((n) => n.type === "drawing").length <= 1 && blocks.every((n) => n.type === "drawing" || (n.type === "paragraph" && !n.content?.length)));
    setOpen("menu");
  }

  if (missing || (notes && !note && content !== undefined)) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
        <span className="text-5xl" aria-hidden="true">
          🔍
        </span>
        <h1 className="mt-4 text-lg font-bold text-gray-900 dark:text-white">This page doesn&apos;t exist</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">It may have been deleted for good.</p>
        <Link href="/notes" className="mt-5 rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black">
          Back to notes
        </Link>
      </main>
    );
  }

  const trashed = Boolean(note?.trashedAt);
  const loading = content === undefined || !note;
  const font = note?.font === "serif" ? "note-font-serif" : note?.font === "mono" ? "note-font-mono" : "";

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      {/* Page bar under the header: where this page lives, save state, share, favorite, menu */}
      <div className="sticky top-[60px] z-30 flex h-[52px] items-center gap-1 border-b border-gray-100 bg-white/80 px-2 backdrop-blur-md sm:px-4 dark:border-zinc-800 dark:bg-[#0f1113]/80">
        <div className="min-w-0 flex-1">
          {note && board && !loading ? (
            <div className="flex min-w-0 items-center gap-2 pl-1">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1d9bf0]/10 text-base leading-none text-[#1d9bf0]" aria-hidden="true">
                {note.icon || <PageGlyphBoard />}
              </span>
              <input
                value={title}
                onChange={(e) => changeTitle(e.target.value)}
                readOnly={trashed}
                placeholder="Untitled drawing"
                aria-label="Drawing title"
                maxLength={200}
                className="min-w-0 flex-1 rounded-full bg-transparent px-2 py-1 text-[16px] font-bold text-gray-900 outline-none placeholder:text-gray-400 hover:bg-gray-100 focus:bg-gray-100 dark:text-white dark:placeholder:text-zinc-500 dark:hover:bg-white/[0.06] dark:focus:bg-white/[0.06]"
              />
            </div>
          ) : (
            note && <Breadcrumbs note={note} />
          )}
        </div>
        {!trashed && !loading && <SaveStatus state={state} error={error} />}
        {!trashed && note && (
          <>
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpen(open === "share" ? null : "share")}
                aria-expanded={open === "share"}
                className={`ml-1 flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${
                  note.shareId
                    ? "bg-[#1d9bf0]/10 text-[#1d9bf0] hover:bg-[#1d9bf0]/15"
                    : "border border-gray-200 text-gray-900 hover:bg-gray-50 dark:border-zinc-700 dark:text-white dark:hover:bg-white/[0.06]"
                }`}
              >
                {note.shareId && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
                  </svg>
                )}
                Share
              </button>
              {open === "share" && <SharePanel note={note} onClose={close} />}
            </div>
            <button
              type="button"
              onClick={() => update(id, { favorite: !note.favorite })}
              aria-pressed={note.favorite}
              aria-label={note.favorite ? "Remove from favorites" : "Add to favorites"}
              title={note.favorite ? "Remove from favorites" : "Add to favorites"}
              className={iconButton}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill={note.favorite ? "#f5b400" : "none"} stroke={note.favorite ? "#f5b400" : "currentColor"} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
              </svg>
            </button>
            <div className="relative">
              <button type="button" onClick={openMenu} aria-label="Page options" aria-expanded={open === "menu"} className={iconButton}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <circle cx="5" cy="12" r="1.8" />
                  <circle cx="12" cy="12" r="1.8" />
                  <circle cx="19" cy="12" r="1.8" />
                </svg>
              </button>
              {open === "menu" && <PageMenu note={note} words={words} onClose={close} onDuplicate={duplicate} onTrash={moveToTrash} onExport={exportMarkdown} onBoard={board || pageEmpty ? switchKind : null} />}
            </div>
          </>
        )}
      </div>

      {trashed && (
        <div className="flex flex-wrap items-center justify-center gap-3 border-b border-red-100 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
          <span className="font-semibold">This page is in the trash.</span>
          <button type="button" onClick={() => restore(id)} className="cursor-pointer rounded-full bg-red-600 px-3.5 py-1.5 font-bold text-white hover:bg-red-700">
            Restore page
          </button>
          {confirmDelete ? (
            <button
              type="button"
              onClick={async () => {
                if (await destroy(id)) router.push("/notes");
              }}
              className="cursor-pointer rounded-full border border-red-300 px-3.5 py-1.5 font-bold hover:bg-red-100 dark:border-red-500/40 dark:hover:bg-red-500/10"
            >
              Yes, delete for good
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="cursor-pointer rounded-full border border-red-300 px-3.5 py-1.5 font-bold hover:bg-red-100 dark:border-red-500/40 dark:hover:bg-red-500/10">
              Delete for good
            </button>
          )}
        </div>
      )}

      {board && !loading && note ? (
        <div className="flex h-[calc(100dvh-112px)] min-h-[420px] flex-col">
          <div className="relative min-h-0 flex-1">
            {!boardFull && (
              <DrawingCanvas key={`${id}-${editorKey}`} mode="page" elements={boardElements(content)} readOnly={trashed} onChange={onBoardChange} onToggleFull={() => setBoardFull(true)} />
            )}
          </div>
          {boardFull && (
            <DrawingCanvas
              key={`${id}-full`}
              mode="full"
              elements={boardElements(content)}
              readOnly={trashed}
              onChange={onBoardChange}
              onToggleFull={() => setBoardFull(false)}
              onDone={() => setBoardFull(false)}
            />
          )}
        </div>
      ) : (
      <>
      {/* The page fills the space beside the sidebar; wide screens add a rail with its outline and details. */}
      <div className="flex w-full flex-1">
      <div className="note-wide-host min-w-0 flex-1 border-gray-100 pb-[40vh] [container-type:inline-size] xl:border-r dark:border-zinc-800">
        <div className={`mx-auto w-full px-5 sm:px-10 lg:px-14 ${note?.fullWidth ? "" : "max-w-[1000px]"} ${font} ${note?.smallText ? "note-small" : ""} pt-6`}>
        {loading ? (
          <div aria-busy="true" className="animate-pulse space-y-4 pt-10">
            <div className="h-16 w-16 rounded-2xl bg-gray-100 dark:bg-white/[0.06]" />
            <div className="h-9 w-2/3 rounded-full bg-gray-100 dark:bg-white/[0.06]" />
            <div className="h-4 w-full rounded-full bg-gray-100 dark:bg-white/[0.06]" />
            <div className="h-4 w-5/6 rounded-full bg-gray-100 dark:bg-white/[0.06]" />
          </div>
        ) : (
          <div className="note-appear">
            <div className="group relative">
              {note.cover && (
                <div className="group/cover relative aspect-[3/1] max-h-[260px] w-full overflow-hidden rounded-2xl bg-gray-100 dark:bg-white/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={note.cover} alt="" className="h-full w-full object-cover" />
                  {!trashed && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover/cover:opacity-100">
                      <button type="button" onClick={setCover} disabled={coverBusy} className="cursor-pointer rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur hover:bg-black/75">
                        {coverBusy ? "Uploading…" : "Change cover"}
                      </button>
                      <button type="button" onClick={() => update(id, { cover: "" })} className="cursor-pointer rounded-full bg-black/60 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur hover:bg-black/75">
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              )}
              {note.icon && (
                <div className={`relative ${note.cover ? "-mt-10 ml-5" : "mt-4"}`}>
                  <button
                    type="button"
                    disabled={trashed}
                    onClick={() => setOpen(open === "icon" ? null : "icon")}
                    aria-label="Change icon"
                    className={`flex h-[76px] w-[76px] cursor-pointer items-center justify-center rounded-[22px] bg-gray-100 text-[42px] leading-none transition-transform hover:scale-[1.03] disabled:cursor-default disabled:hover:scale-100 dark:bg-zinc-900 ${
                      note.cover ? "ring-4 ring-white dark:ring-[#0f1113]" : ""
                    }`}
                  >
                    {note.icon}
                  </button>
                  {open === "icon" && (
                    <IconPicker
                      hasIcon
                      onPick={(icon) => {
                        setOpen(null);
                        update(id, { icon });
                      }}
                      onClose={close}
                    />
                  )}
                </div>
              )}
              {!trashed && (!note.icon || !note.cover) && (
                <div className={`relative flex flex-wrap gap-2 pt-4 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 ${note.icon || note.cover ? "" : "sm:pt-6"}`}>
                  {!note.icon && (
                    <>
                      <button type="button" onClick={() => setOpen(open === "icon" ? null : "icon")} className="note-chip">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M8.5 14.5a4.5 4.5 0 007 0M9 9.5h.01M15 9.5h.01" />
                        </svg>
                        Add icon
                      </button>
                      {open === "icon" && (
                        <IconPicker
                          hasIcon={false}
                          onPick={(icon) => {
                            setOpen(null);
                            update(id, { icon });
                          }}
                          onClose={close}
                        />
                      )}
                    </>
                  )}
                  {!note.cover && (
                    <button type="button" onClick={setCover} disabled={coverBusy} className="note-chip">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="4" width="18" height="16" rx="3" />
                        <circle cx="9" cy="10" r="1.6" />
                        <path d="M21 16l-5-5-9 9" />
                      </svg>
                      {coverBusy ? "Uploading…" : "Add cover"}
                    </button>
                  )}
                </div>
              )}
              <div className="mt-4" />
              <textarea
                ref={titleRef}
                value={title}
                rows={1}
                readOnly={trashed}
                maxLength={200}
                placeholder="Untitled"
                aria-label="Page title"
                onChange={(e) => changeTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || (e.key === "ArrowDown" && e.currentTarget.selectionStart === title.length)) {
                    e.preventDefault();
                    const ed = editorRef.current;
                    if (!ed) return;
                    ed.commands.focus("start");
                    // Move the cursor now, not on the next frame, so the next keys land in the page.
                    ed.view.focus();
                  }
                }}
                className="note-title block w-full resize-none overflow-hidden bg-transparent font-extrabold leading-[1.12] tracking-[-0.025em] text-gray-900 outline-none placeholder:text-gray-300 dark:text-white dark:placeholder:text-zinc-700"
              />
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500 dark:text-zinc-400">
                <span>Edited {timeAgo(note.updatedAt)}</span>
                {note.shareId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="flex items-center gap-1 font-semibold text-[#1d9bf0]">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
                      </svg>
                      Public
                    </span>
                  </>
                )}
              </p>
            </div>
            <div className="mt-6 border-t border-gray-100 pt-6 dark:border-zinc-800">
              <NoteEditor key={`${id}-${editorKey}`} initial={content ?? null} readOnly={trashed} label={`${title || "Untitled"} content`} onChange={onChange} onNewPage={onNewPage} editorRef={editorRef} />
            </div>
          </div>
        )}
        </div>
      </div>
      {note && !loading && <PageRail note={note} headings={outline?.headings ?? headingsOf(content)} words={outline?.words ?? null} />}
      </div>
      </>
      )}
    </main>
  );
}
