"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { NoteSummary } from "@/lib/notes";
import { readThemePref, THEME_EVENT, THEME_KEY, type ThemePref } from "@/lib/theme";
import { useNotes } from "./NotesContext";

const EXPANDED_KEY = "rb_notes_open";
export const QUICK_FIND_EVENT = "rb:notes-quick-find";

function readExpanded(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(EXPANDED_KEY) || "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function PageGlyph({ size = 16, board = false }: { size?: number; board?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {board ? <path d="M4 19c3-1 4-6 7-6s2 4 5 4 3-3 4-4M15.5 4.5l4 4L11 17l-4.5.5.5-4.5z" /> : <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h4" />}
    </svg>
  );
}

const rowButton =
  "flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-200/70 hover:text-gray-800 dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200";

// The feed's navigation pill: grey when open, bold when it's the page you're on.
const pill = (active: boolean) =>
  active
    ? "bg-gray-100 font-bold text-gray-900 dark:bg-white/10 dark:text-white"
    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white";

type Drop = { id: string; zone: "before" | "inside" | "after" } | null;

type TreeProps = {
  activeId: string | null;
  expanded: Set<string>;
  toggle: (id: string, open?: boolean) => void;
  onAdd: (parent: string) => void;
  onTrash: (note: NoteSummary) => void;
  dragging: string | null;
  setDragging: (id: string | null) => void;
  drop: Drop;
  setDrop: (d: Drop) => void;
  onDrop: () => void;
};

function TreeRow({ note, depth, ...p }: TreeProps & { note: NoteSummary; depth: number }) {
  const { childrenOf, ancestorsOf } = useNotes();
  const kids = childrenOf(note.id);
  const open = p.expanded.has(note.id);
  const active = note.id === p.activeId;
  const zone = p.drop?.id === note.id ? p.drop.zone : null;
  return (
    <li>
      <div
        draggable
        onDragStart={(e) => {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", note.title || "Untitled");
          p.setDragging(note.id);
        }}
        onDragEnd={() => {
          p.setDragging(null);
          p.setDrop(null);
        }}
        onDragOver={(e) => {
          if (!p.dragging || p.dragging === note.id || ancestorsOf(note.id).some((a) => a.id === p.dragging)) return;
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          const y = (e.clientY - r.top) / r.height;
          const next: Drop = { id: note.id, zone: y < 0.28 ? "before" : y > 0.72 ? "after" : "inside" };
          if (p.drop?.id !== next.id || p.drop.zone !== next.zone) p.setDrop(next);
        }}
        onDrop={(e) => {
          e.preventDefault();
          p.onDrop();
        }}
        className={`group relative flex h-9 items-center gap-0.5 rounded-full pr-1 text-[15px] transition-colors ${pill(active)} ${
          zone === "inside" ? "bg-[#1d9bf0]/10 ring-2 ring-[#1d9bf0]/50" : ""
        } ${p.dragging === note.id ? "opacity-40" : ""}`}
        style={{ paddingLeft: 4 + depth * 16 }}
      >
        {zone === "before" && <span className="pointer-events-none absolute -top-px left-3 right-3 h-0.5 rounded-full bg-[#1d9bf0]" />}
        {zone === "after" && <span className="pointer-events-none absolute -bottom-px left-3 right-3 h-0.5 rounded-full bg-[#1d9bf0]" />}
        <button type="button" onClick={() => p.toggle(note.id)} aria-label={open ? "Collapse" : "Expand"} aria-expanded={open} className={rowButton}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-150 ${open ? "rotate-90" : ""}`}>
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
        <Link href={`/notes/${note.id}`} aria-current={active ? "page" : undefined} draggable={false} className="flex min-w-0 flex-1 items-center gap-2 py-1">
          <span className="flex w-5 shrink-0 justify-center text-base leading-none text-gray-500 dark:text-zinc-500" aria-hidden="true">
            {note.icon || <PageGlyph size={18} board={note.board} />}
          </span>
          <span className="truncate">{note.title || "Untitled"}</span>
        </Link>
        <span className="flex items-center opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
          <button type="button" onClick={() => p.onTrash(note)} aria-label={`Move ${note.title || "Untitled"} to trash`} title="Move to trash" className={rowButton}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a1 1 0 01-1 1H7a1 1 0 01-1-1L5 6" />
            </svg>
          </button>
          <button type="button" onClick={() => p.onAdd(note.id)} aria-label={`Add a page inside ${note.title || "Untitled"}`} title="Add a page inside" className={rowButton}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        </span>
      </div>
      {open &&
        (kids.length ? (
          <ul>
            {kids.map((k) => (
              <TreeRow key={k.id} note={k} depth={depth + 1} {...p} />
            ))}
          </ul>
        ) : (
          <p className="h-8 text-[13px] leading-8 text-gray-400 dark:text-zinc-600" style={{ paddingLeft: 40 + (depth + 1) * 16 }}>
            No pages inside
          </p>
        ))}
    </li>
  );
}

function subscribeTheme(cb: () => void) {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
}

// Auto → Light → Dark, the same setting as the rest of Reblet.
export function ThemeButton({ className }: { className: string }) {
  const pref = useSyncExternalStore(subscribeTheme, readThemePref, () => "system" as ThemePref);
  const next: ThemePref = pref === "system" ? "light" : pref === "light" ? "dark" : "system";
  const label = { system: "Auto", light: "Light", dark: "Dark" }[pref];
  return (
    <button
      type="button"
      onClick={() => {
        try {
          if (next === "system") localStorage.removeItem(THEME_KEY);
          else localStorage.setItem(THEME_KEY, next);
        } catch {}
        window.dispatchEvent(new Event(THEME_EVENT));
      }}
      title={`Theme: ${label}`}
      aria-label={`Theme: ${label}. Switch to ${{ system: "Auto", light: "Light", dark: "Dark" }[next]}`}
      className={className}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {pref === "dark" ? <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /> : pref === "light" ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></> : <><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 3a9 9 0 010 18z" fill="currentColor" /></>}
      </svg>
    </button>
  );
}

function TrashPanel({ activeId, onClose }: { activeId: string | null; onClose: () => void }) {
  const router = useRouter();
  const { notes, byId, restore, destroy } = useNotes();
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  // Only the page each deletion started from; the pages inside it come back with it.
  const trashed = (notes ?? [])
    .filter((n) => n.trashedAt && !(n.parent && byId.get(n.parent)?.trashedAt === n.trashedAt))
    .filter((n) => (n.title || "Untitled").toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.trashedAt ?? "").localeCompare(a.trashedAt ?? ""));
  return (
    <div ref={ref} className="note-popover bottom-full left-2 mb-2 w-[min(320px,calc(100vw-32px))] p-2 md:bottom-0 md:left-full md:mb-0 md:ml-2" role="dialog" aria-label="Trash">
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the trash" aria-label="Search trash" className="mb-1.5 h-9 w-full rounded-full bg-gray-100 px-4 text-sm outline-none dark:bg-white/10" />
      <div className="max-h-72 overflow-y-auto">
        {trashed.length ? (
          <ul>
            {trashed.map((n) => (
              <li key={n.id} className="group flex h-9 items-center gap-1 rounded-full pl-3 pr-1 text-sm text-gray-700 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]">
                <Link href={`/notes/${n.id}`} onClick={onClose} className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="flex w-4 justify-center" aria-hidden="true">
                    {n.icon || <PageGlyph board={n.board} />}
                  </span>
                  <span className="truncate">{n.title || "Untitled"}</span>
                </Link>
                <button type="button" onClick={() => restore(n.id)} aria-label={`Restore ${n.title || "Untitled"}`} title="Restore" className={rowButton}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.7L3 8M3 3v5h5" />
                  </svg>
                </button>
                {confirming === n.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setConfirming(null);
                      if ((await destroy(n.id)) && activeId === n.id) router.push("/notes");
                    }}
                    className="h-7 shrink-0 cursor-pointer rounded-full bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                ) : (
                  <button type="button" onClick={() => setConfirming(n.id)} aria-label={`Delete ${n.title || "Untitled"} for good`} title="Delete for good" className={rowButton}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2 py-6 text-center text-xs text-gray-400 dark:text-zinc-500">{q ? "No matches" : "Nothing in the trash"}</p>
        )}
      </div>
      <p className="border-t border-gray-100 px-2 pt-1.5 text-[11px] text-gray-400 dark:border-zinc-800 dark:text-zinc-500">Pages in the trash are deleted after 30 days.</p>
    </div>
  );
}

const navItem = "flex h-11 w-full cursor-pointer items-center gap-3.5 rounded-full px-3 text-[16px] transition-colors";
const sectionLabel = "px-3 pb-1.5 pt-4 text-xs font-bold uppercase tracking-[0.08em] text-gray-400 dark:text-zinc-500";

// The pages in your notes as a tree, with favorites, search, the trash and settings.
export default function NotesSidebar({ activeId, onNavigate }: { activeId: string | null; onNavigate?: () => void }) {
  const router = useRouter();
  const { notes, failed, byId, childrenOf, ancestorsOf, create, trash, move, reload } = useNotes();
  // Which pages were open is remembered on this device.
  const [expanded, setExpanded] = useState<Set<string>>(readExpanded);
  const [trashOpen, setTrashOpen] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop>(null);

  useEffect(() => {
    try {
      localStorage.setItem(EXPANDED_KEY, JSON.stringify([...expanded]));
    } catch {}
  }, [expanded]);

  // The open page's parents unfold so it shows in the tree.
  const [shownFor, setShownFor] = useState<string | null>(null);
  if (activeId && notes && shownFor !== activeId && byId.has(activeId)) {
    setShownFor(activeId);
    const parents = ancestorsOf(activeId).map((n) => n.id);
    if (parents.some((p) => !expanded.has(p))) setExpanded(new Set([...expanded, ...parents]));
  }

  function toggle(id: string, open?: boolean) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function add(parent: string | null) {
    const page = await create({ parent });
    if (!page) return;
    if (parent) toggle(parent, true);
    onNavigate?.();
    router.push(`/notes/${page.id}`);
  }

  async function moveToTrash(note: NoteSummary) {
    if (!(await trash(note.id))) return;
    // Leaving a page that just went to the trash, or one inside it.
    if (activeId && (activeId === note.id || ancestorsOf(activeId).some((a) => a.id === note.id))) {
      router.push(note.parent ? `/notes/${note.parent}` : "/notes");
    }
  }

  // Dropping a page before or after another puts it beside that page; dropping on it puts it inside.
  function onDrop() {
    const d = drop;
    const id = dragging;
    setDrop(null);
    setDragging(null);
    if (!d || !id) return;
    const target = byId.get(d.id);
    if (!target) return;
    if (d.zone === "inside") {
      move(id, target.id, Date.now());
      toggle(target.id, true);
      return;
    }
    const siblings = childrenOf(target.parent).filter((n) => n.id !== id);
    const i = siblings.findIndex((n) => n.id === target.id);
    const prev = d.zone === "before" ? siblings[i - 1] : target;
    const next = d.zone === "before" ? target : siblings[i + 1];
    const order = prev && next ? (prev.order + next.order) / 2 : prev ? prev.order + 1000 : next ? next.order - 1000 : Date.now();
    move(id, target.parent, order);
  }

  const favorites = (notes ?? []).filter((n) => n.favorite && !n.trashedAt).sort((a, b) => a.order - b.order);
  const roots = childrenOf(null);
  const tree: TreeProps = { activeId, expanded, toggle, onAdd: add, onTrash: moveToTrash, dragging, setDragging, drop, setDrop, onDrop };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-3 pt-3">
        <Link href="/notes" onClick={onNavigate} aria-current={activeId ? undefined : "page"} className={`${navItem} ${pill(!activeId)}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill={activeId ? "none" : "currentColor"} stroke="currentColor" strokeWidth={activeId ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" />
          </svg>
          Home
        </Link>
        <button type="button" onClick={() => window.dispatchEvent(new Event(QUICK_FIND_EVENT))} className={`${navItem} ${pill(false)} md:hidden`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          Search
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" onClick={(e) => (e.target as HTMLElement).closest("a") && onNavigate?.()}>
        {!notes ? (
          failed ? (
            <div className="px-2 py-6 text-center text-sm text-gray-500 dark:text-zinc-400">
              Couldn&apos;t load your notes.{" "}
              <button type="button" onClick={reload} className="cursor-pointer font-medium text-gray-900 underline dark:text-white">
                Try again
              </button>
            </div>
          ) : (
            <div aria-busy="true" className="space-y-2.5 px-2 pt-3">
              {[70, 55, 80, 45, 62].map((w) => (
                <div key={w} className="h-4 animate-pulse rounded bg-black/[0.05] dark:bg-white/[0.06]" style={{ width: `${w}%` }} />
              ))}
            </div>
          )
        ) : (
          <>
            {favorites.length > 0 && (
              <section className="mb-3">
                <h2 className={sectionLabel}>Favorites</h2>
                <ul>
                  {favorites.map((n) => (
                    <li key={n.id}>
                      <Link
                        href={`/notes/${n.id}`}
                        className={`flex h-9 items-center gap-2.5 rounded-full px-3 text-[15px] transition-colors ${pill(n.id === activeId)}`}
                      >
                        <span className="flex w-5 shrink-0 justify-center text-base leading-none text-gray-500" aria-hidden="true">
                          {n.icon || <PageGlyph size={18} board={n.board} />}
                        </span>
                        <span className="truncate">{n.title || "Untitled"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section
              onDragOver={(e) => {
                // Dropping below the last page moves a page to the top level.
                if (dragging && e.target === e.currentTarget) e.preventDefault();
              }}
              onDrop={(e) => {
                if (e.target !== e.currentTarget || !dragging) return;
                e.preventDefault();
                move(dragging, null, Date.now());
                setDragging(null);
                setDrop(null);
              }}
              className="pb-6"
            >
              <h2 className={`group flex items-center ${sectionLabel}`}>
                Pages
                <button type="button" onClick={() => add(null)} aria-label="Add a page" className="-my-1 ml-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-full opacity-0 hover:bg-gray-100 group-hover:opacity-100 dark:hover:bg-white/10">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </button>
              </h2>
              {roots.length ? (
                <ul>
                  {roots.map((n) => (
                    <TreeRow key={n.id} note={n} depth={0} {...tree} />
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-2 text-sm text-gray-400 dark:text-zinc-500">No pages yet</p>
              )}
              <button type="button" onClick={() => add(null)} className="mt-1 flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-full px-3 text-[15px] font-semibold text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/10">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add a page
              </button>
            </section>
          </>
        )}
      </div>

      <div className="relative border-t border-gray-100 px-3 py-2 dark:border-zinc-800">
        <button type="button" onClick={() => setTrashOpen((o) => !o)} aria-expanded={trashOpen} className={`${navItem} ${pill(trashOpen)}`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a1 1 0 01-1 1H7a1 1 0 01-1-1L5 6" />
          </svg>
          Trash
        </button>
        {trashOpen && <TrashPanel activeId={activeId} onClose={() => setTrashOpen(false)} />}
        <Link href="/feed" className={`${navItem} ${pill(false)} md:hidden`}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back to the feed
        </Link>
      </div>
    </div>
  );
}
