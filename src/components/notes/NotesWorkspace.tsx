"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { NotesProvider, useNotes } from "./NotesContext";
import NotesSidebar, { PageGlyph, QUICK_FIND_EVENT, ThemeButton } from "./NotesSidebar";
import { useSidebar } from "./sidebar-state";
import { TEMPLATES } from "./templates";
import Avatar from "@/components/feed/Avatar";

// Phones open the sidebar as a drawer from the page's top bar.
export const DRAWER_EVENT = "rb:notes-drawer";

const APP_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, "Apple Color Emoji", Arial, sans-serif';

type Hit = { id: string; title: string; icon: string; snippet: string };

// ⌘K: jump to any page by title or by what's written in it, or start a new one.
function QuickFind({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { notes, create } = useNotes();
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const query = q.trim().toLowerCase();

  useEffect(() => {
    if (query.length < 2) return;
    const t = window.setTimeout(() => {
      fetch(`/api/notes?q=${encodeURIComponent(query)}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setRemote(d.results))
        .catch(() => {});
    }, 200);
    return () => window.clearTimeout(t);
  }, [query]);

  const live = (notes ?? []).filter((n) => !n.trashedAt);
  const titleHits: Hit[] = (query ? live.filter((n) => (n.title || "Untitled").toLowerCase().includes(query)) : [...live].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)))
    .slice(0, 8)
    .map((n) => ({ id: n.id, title: n.title, icon: n.icon, snippet: "" }));
  const hits = [...titleHits, ...(query.length >= 2 ? remote : []).filter((r) => !titleHits.some((t) => t.id === r.id))].slice(0, 12);
  const total = hits.length + (query ? 1 : 0);
  const selected = Math.min(sel, Math.max(0, total - 1));

  async function choose(i: number) {
    onClose();
    if (i < hits.length) return router.push(`/notes/${hits[i].id}`);
    const page = await create({ title: q.trim() });
    if (page) router.push(`/notes/${page.id}`);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/40 px-3 pt-[12vh] backdrop-blur-[1px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="note-appear w-full max-w-[600px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)] dark:border-zinc-800 dark:bg-[#0f1113]" role="dialog" aria-label="Search notes">
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 dark:border-zinc-800">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-gray-400" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setSel(0);
              if (e.target.value.trim().length < 2) setRemote([]);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setSel((s) => (s + 1) % Math.max(1, total));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSel((s) => (s - 1 + Math.max(1, total)) % Math.max(1, total));
              } else if (e.key === "Enter" && total) {
                e.preventDefault();
                choose(selected);
              }
            }}
            placeholder="Search your notes or type a new page name…"
            aria-label="Search notes"
            className="h-14 min-w-0 flex-1 bg-transparent text-[16px] text-gray-900 outline-none placeholder:text-gray-400 dark:text-zinc-100"
          />
          <kbd className="hidden rounded-md bg-gray-100 px-1.5 py-0.5 font-sans text-[11px] text-gray-500 sm:block dark:bg-white/10 dark:text-zinc-400">esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
          {!query && hits.length > 0 && <p className="px-3 pb-1 pt-1.5 text-xs font-bold uppercase tracking-[0.08em] text-gray-400 dark:text-zinc-500">Recent</p>}
          {hits.map((h, i) => (
            <button
              key={h.id}
              type="button"
              onMouseEnter={() => setSel(i)}
              onClick={() => choose(i)}
              ref={(el) => {
                if (i === selected) el?.scrollIntoView({ block: "nearest" });
              }}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left ${i === selected ? "bg-gray-100 dark:bg-white/[0.08]" : ""}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-lg leading-none text-gray-500 dark:bg-white/10 dark:text-zinc-400" aria-hidden="true">
                {h.icon || <PageGlyph />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-gray-900 dark:text-zinc-100">{h.title || "Untitled"}</span>
                {h.snippet && <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-zinc-400">{h.snippet}</span>}
              </span>
              {i === selected && <span className="text-xs text-gray-400">↵</span>}
            </button>
          ))}
          {query && (
            <button
              type="button"
              onMouseEnter={() => setSel(hits.length)}
              onClick={() => choose(hits.length)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-[15px] text-gray-700 dark:text-zinc-300 ${selected === hits.length ? "bg-gray-100 dark:bg-white/[0.08]" : ""}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1d9bf0]/10 text-lg font-semibold text-[#1d9bf0]" aria-hidden="true">
                +
              </span>
              <span className="min-w-0 truncate">
                New page “<span className="font-medium text-gray-900 dark:text-white">{q.trim()}</span>”
              </span>
            </button>
          )}
          {!query && !hits.length && <p className="px-3 py-8 text-center text-sm text-gray-400">No pages yet. Type a name to create one.</p>}
        </div>
        <div className="flex gap-4 border-t border-gray-100 px-5 py-2.5 text-xs text-gray-400 dark:border-zinc-800 dark:text-zinc-500">
          <span>↑↓ to move</span>
          <span>↵ to open</span>
          <span className="ml-auto hidden sm:inline">⌘\ toggles the sidebar</span>
        </div>
      </div>
    </div>
  );
}

function Toast() {
  const { toast } = useNotes();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2" role="status" aria-live="polite">
      <div className="note-toast rounded-full bg-[#1d9bf0] px-5 py-2.5 text-[15px] font-semibold text-white shadow-lg">{toast}</div>
    </div>
  );
}

const headerButton =
  "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white";

// The bar across the top, in the feed's style: the Reblet mark, search, theme, new page and the way back.
function NotesHeader({ onMenu, onToggleSidebar, collapsed }: { onMenu: () => void; onToggleSidebar: () => void; collapsed: boolean }) {
  const router = useRouter();
  const { create } = useNotes();
  const [busy, setBusy] = useState(false);
  async function newPage() {
    setBusy(true);
    const page = await create({});
    setBusy(false);
    if (page) router.push(`/notes/${page.id}`);
  }
  return (
    <header className="sticky top-0 z-40 flex h-[60px] items-center gap-2 border-b border-gray-100 bg-white/80 px-3 backdrop-blur-md sm:px-4 dark:border-zinc-800 dark:bg-[#0f1113]/80">
      <button type="button" onClick={onMenu} aria-label="Open pages" className={`${headerButton} md:hidden`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
        aria-expanded={!collapsed}
        title={`${collapsed ? "Show" : "Hide"} sidebar (Ctrl+\\)`}
        className={`${headerButton} hidden md:flex`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M9 4v16" />
          <path d={collapsed ? "M13.5 10l2 2-2 2" : "M16 10l-2 2 2 2"} />
        </svg>
      </button>
      <Link href="/notes" className="flex shrink-0 items-center gap-2.5 pl-1 pr-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/favicon.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
        <span className="hidden text-lg font-bold tracking-tight text-gray-900 sm:inline dark:text-white">Notes</span>
      </Link>
      <div className="mx-2 hidden min-w-0 max-w-[440px] flex-1 sm:block md:mx-6">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(QUICK_FIND_EVENT))}
          className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-full bg-gray-100 px-4 text-left transition-colors hover:bg-gray-200/70 dark:bg-white/10 dark:hover:bg-white/[0.14]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-gray-500 dark:text-zinc-400" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[15px] text-gray-500 dark:text-zinc-400">Search notes</span>
          <kbd className="hidden rounded-md bg-white px-1.5 py-0.5 font-sans text-[11px] font-medium text-gray-500 shadow-sm lg:block dark:bg-white/10 dark:text-zinc-400 dark:shadow-none">⌘K</kbd>
        </button>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button type="button" onClick={() => window.dispatchEvent(new Event(QUICK_FIND_EVENT))} aria-label="Search notes" className={`${headerButton} sm:hidden`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>
        <ThemeButton className={headerButton} />
        <Link href="/feed" aria-label="Back to the feed" title="Back to the feed" className={`${headerButton} hidden sm:flex`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z" />
          </svg>
        </Link>
        <button
          type="button"
          onClick={newPage}
          disabled={busy}
          className="ml-1 flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-gray-900 px-4 text-[15px] font-bold text-white transition-colors hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="hidden sm:inline">New page</span>
        </button>
      </div>
    </header>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const activeId = pathname.match(/^\/notes\/([^/]+)/)?.[1] ?? null;
  const { collapsed, width, toggle, setWidth } = useSidebar();
  const [finding, setFinding] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [resizing, setResizing] = useState(false);
  const closeDrawer = useCallback(() => setDrawer(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFinding((f) => !f);
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        toggle();
      }
    };
    const onFind = () => {
      setDrawer(false);
      setFinding(true);
    };
    const onDrawer = () => setDrawer(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(QUICK_FIND_EVENT, onFind);
    window.addEventListener(DRAWER_EVENT, onDrawer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(QUICK_FIND_EVENT, onFind);
      window.removeEventListener(DRAWER_EVENT, onDrawer);
    };
  }, [toggle]);

  function startResize(e: React.PointerEvent) {
    e.preventDefault();
    setResizing(true);
    const move = (ev: PointerEvent) => setWidth(ev.clientX);
    const up = () => {
      setResizing(false);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div
      className={`notes-app min-h-screen bg-white text-gray-900 dark:bg-[#0f1113] dark:text-zinc-100 ${resizing ? "cursor-col-resize select-none" : ""}`}
      style={{ fontFamily: APP_FONT, ["--sidebar" as string]: `${collapsed ? 0 : width}px` }}
    >
      <NotesHeader onMenu={() => setDrawer(true)} onToggleSidebar={toggle} collapsed={collapsed} />

      {/* Sidebar (tablet and up), under the header like the feed's navigation */}
      <aside
        aria-label="Your pages"
        className={`fixed bottom-0 left-0 top-[60px] z-30 hidden border-r border-gray-100 bg-white transition-transform duration-200 md:block dark:border-zinc-800 dark:bg-[#0f1113] ${collapsed ? "-translate-x-full" : ""}`}
        style={{ width }}
      >
        <NotesSidebar activeId={activeId} />
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          onPointerDown={startResize}
          onDoubleClick={() => setWidth(272)}
          className="absolute inset-y-0 -right-1 w-2 cursor-col-resize after:absolute after:inset-y-0 after:right-[3px] after:w-0.5 after:bg-transparent after:transition-colors hover:after:bg-[#1d9bf0]/50"
        />
      </aside>

      {/* Drawer (phones) */}
      <div className={`fixed inset-0 z-50 md:hidden ${drawer ? "" : "pointer-events-none"}`} inert={!drawer}>
        <button type="button" aria-label="Close menu" tabIndex={-1} onClick={closeDrawer} className={`absolute inset-0 bg-black/40 transition-opacity ${drawer ? "opacity-100" : "opacity-0"}`} />
        <aside className={`absolute inset-y-0 left-0 flex w-[85vw] max-w-[320px] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl transition-transform duration-200 dark:bg-[#0f1113] ${drawer ? "translate-x-0" : "-translate-x-full"}`}>
          <Link href="/notes" onClick={closeDrawer} className="flex h-[60px] shrink-0 items-center gap-2.5 border-b border-gray-100 px-5 dark:border-zinc-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.png" alt="" width={28} height={28} className="h-7 w-7 rounded-lg" />
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">Notes</span>
          </Link>
          <div className="min-h-0 flex-1">
            <NotesSidebar activeId={activeId} onNavigate={closeDrawer} />
          </div>
        </aside>
      </div>

      <div className={`flex min-h-[calc(100vh-60px)] min-w-0 flex-col md:ml-[var(--sidebar)] ${resizing ? "" : "transition-[margin] duration-200"}`}>{children}</div>

      {finding && <QuickFind onClose={() => setFinding(false)} />}
      <Toast />
    </div>
  );
}

// Reblet Notes: the page tree on the left, the open page beside it.
export default function NotesWorkspace({ children }: { children: React.ReactNode }) {
  const { status } = useSession();

  if (status === "unauthenticated") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center dark:bg-[#0f1113]" style={{ fontFamily: APP_FONT }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/favicon.png" alt="" width={56} height={56} className="h-14 w-14 rounded-2xl" />
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Reblet Notes</h1>
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500 dark:text-zinc-400">
          Notes, to-do lists, interview prep and job trackers in one place. Share any page with a link.
        </p>
        <Link href="/login?callbackUrl=/notes" className="mt-6 rounded-full bg-gray-900 px-6 py-3 text-[15px] font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-black">
          Sign in to start writing
        </Link>
      </main>
    );
  }

  return (
    <NotesProvider>
      <Shell>{children}</Shell>
    </NotesProvider>
  );
}

type HomeTab = "recent" | "favorites" | "shared";

function ago(iso: string) {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Which day bucket a page falls in, for the home list.
function bucket(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const t = d.getTime();
  if (t >= today.getTime()) return "Today";
  if (t >= today.getTime() - 86400000) return "Yesterday";
  if (t >= today.getTime() - 6 * 86400000) return "This week";
  if (t >= today.getTime() - 29 * 86400000) return "This month";
  return "Earlier";
}

// /notes: a composer to start a page, then your pages as a feed by day. Templates sit in the side column.
export function NotesHome() {
  const router = useRouter();
  const { data: session } = useSession();
  const { notes, byId, create } = useNotes();
  const [tab, setTab] = useState<HomeTab>("recent");
  const [creating, setCreating] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  useEffect(() => {
    document.title = "Notes | Reblet";
  }, []);
  const live = (notes ?? []).filter((n) => !n.trashedAt).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const shared = live.filter((n) => n.shareId);
  const favorites = live.filter((n) => n.favorite);
  const list = tab === "favorites" ? favorites : tab === "shared" ? shared : live.slice(0, 80);
  const groups: [string, typeof list][] = [];
  for (const n of list) {
    const b = bucket(n.updatedAt);
    const last = groups[groups.length - 1];
    if (last && last[0] === b) last[1].push(n);
    else groups.push([b, [n]]);
  }

  async function start(templateId: string | null, title?: string, board = false) {
    if (creating) return;
    setCreating(board ? "board" : (templateId ?? "blank"));
    const t = TEMPLATES.find((x) => x.id === templateId);
    const page = await create(board ? { title, board: true } : t ? { title: t.title, icon: t.icon, content: t.content } : title ? { title } : {});
    setCreating(null);
    if (page) router.push(`/notes/${page.id}`);
  }

  const tabs: [HomeTab, string, number][] = [
    ["recent", "Recent", live.length],
    ["favorites", "Favorites", favorites.length],
    ["shared", "Shared", shared.length],
  ];
  const empty = {
    recent: "No pages yet. Give your first one a name above.",
    favorites: "Star a page from its top bar to pin it here.",
    shared: "Pages you share to the web show up here.",
  }[tab];
  const name = session?.user?.name ?? "";

  return (
    <main className="flex min-w-0 flex-1">
      <div className="note-appear min-w-0 flex-1 pb-24 xl:border-r xl:border-gray-100 xl:dark:border-zinc-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(null, draft.trim().slice(0, 200));
          }}
          className="flex items-center gap-3 border-b border-gray-100 px-4 py-4 sm:px-6 dark:border-zinc-800"
        >
          {session?.user?.image ? (
            <Avatar name={name} image={session.user.image} size={40} />
          ) : (
            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-bold text-gray-600 dark:bg-zinc-700 dark:text-zinc-200">
              {(name || "?").charAt(0).toUpperCase()}
            </span>
          )}
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Name a new page or drawing…"
            aria-label="New page title"
            maxLength={200}
            className="min-w-0 flex-1 bg-transparent text-[20px] text-gray-900 outline-none placeholder:text-gray-400 dark:text-white dark:placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={() => start(null, draft.trim().slice(0, 200), true)}
            disabled={Boolean(creating)}
            title="New drawing page"
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-[15px] font-bold text-gray-900 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:border-zinc-700 dark:text-white dark:hover:bg-white/[0.06]"
          >
            <PageGlyph size={17} board />
            <span className="hidden sm:inline">{creating === "board" ? "Creating…" : "Drawing"}</span>
          </button>
          <button
            type="submit"
            disabled={Boolean(creating)}
            className="shrink-0 cursor-pointer rounded-full bg-gray-900 px-5 py-2 text-[15px] font-bold text-white transition-colors hover:bg-gray-800 disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {creating === "blank" ? "Creating…" : "Create"}
          </button>
        </form>

        {/* Narrow screens have no side column, so templates ride along under the composer. */}
        <div className="flex gap-2 overflow-x-auto border-b border-gray-100 px-4 py-3 [scrollbar-width:none] sm:px-6 xl:hidden dark:border-zinc-800 [&::-webkit-scrollbar]:hidden">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => start(t.id)}
              disabled={Boolean(creating)}
              className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 px-3.5 py-1.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-white/[0.04]"
            >
              <span aria-hidden="true">{t.icon}</span>
              {creating === t.id ? "Creating…" : t.title}
            </button>
          ))}
        </div>

        <div role="tablist" aria-label="Pages" className="flex border-b border-gray-100 dark:border-zinc-800">
          {tabs.map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className="relative flex flex-1 cursor-pointer justify-center py-4 text-[15px] font-semibold transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
            >
              <span className={tab === id ? "font-bold text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>
                {label}
                {notes && count > 0 && <span className="ml-1.5 font-normal text-gray-400 dark:text-zinc-500">{count}</span>}
              </span>
              {tab === id && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-[#1d9bf0]" />}
            </button>
          ))}
        </div>

        {!notes ? (
          <div aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-3 border-b border-gray-100 px-4 py-4 sm:px-6 dark:border-zinc-800">
                <div className="h-5 w-5 rounded bg-gray-100 dark:bg-white/[0.06]" />
                <div className="h-3.5 flex-1 rounded-full bg-gray-100 dark:bg-white/[0.06]" style={{ maxWidth: `${60 - i * 7}%` }} />
              </div>
            ))}
          </div>
        ) : list.length ? (
          groups.map(([label, rows]) => (
            <section key={label} aria-label={label}>
              <h2 className="px-4 pb-1 pt-5 text-[13px] font-bold text-gray-500 sm:px-6 dark:text-zinc-500">{label}</h2>
              <ul>
                {rows.map((n) => {
                  const parent = n.parent ? byId.get(n.parent) : null;
                  return (
                    <li key={n.id}>
                      <Link href={`/notes/${n.id}`} className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50 sm:px-6 dark:hover:bg-white/[0.03]">
                        <span className="flex w-6 shrink-0 justify-center text-[19px] leading-none text-gray-400 dark:text-zinc-500" aria-hidden="true">
                          {n.icon || <PageGlyph size={18} board={n.board} />}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[15px]">
                          <span className="font-semibold text-gray-900 dark:text-zinc-100">{n.title || "Untitled"}</span>
                          {parent && <span className="text-gray-400 dark:text-zinc-500"> · {parent.title || "Untitled"}</span>}
                        </span>
                        {n.shareId && <span className="hidden shrink-0 text-[13px] font-semibold text-[#1d9bf0] sm:inline">Public</span>}
                        {n.favorite && (
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="#f5b400" className="shrink-0" aria-label="Favorite">
                            <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
                          </svg>
                        )}
                        <span className="w-16 shrink-0 text-right text-[13px] tabular-nums text-gray-400 dark:text-zinc-500">{ago(n.updatedAt)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        ) : (
          <p className="px-6 py-16 text-center text-[15px] text-gray-500 dark:text-zinc-400">{empty}</p>
        )}
      </div>

      <aside aria-label="Templates" className="sticky top-[60px] hidden h-[calc(100vh-60px)] w-[340px] shrink-0 space-y-4 overflow-y-auto p-4 [scrollbar-width:none] xl:block [&::-webkit-scrollbar]:hidden">
        <section className="overflow-hidden rounded-2xl border border-gray-100 dark:border-zinc-800">
          <h2 className="px-4 pb-1 pt-3 text-[20px] font-extrabold tracking-tight text-gray-900 dark:text-white">Start from a template</h2>
          <ul>
            {TEMPLATES.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => start(t.id)}
                  disabled={Boolean(creating)}
                  className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 disabled:opacity-60 dark:hover:bg-white/[0.03]"
                >
                  <span className="pt-0.5 text-[18px] leading-none" aria-hidden="true">
                    {t.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold text-gray-900 dark:text-white">{creating === t.id ? "Creating…" : t.title}</span>
                    <span className="block text-[13px] text-gray-500 dark:text-zinc-400">{t.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {notes && live.length > 0 && (
          <p className="px-4 text-[13px] leading-relaxed text-gray-400 dark:text-zinc-500">
            {live.length} {live.length === 1 ? "page" : "pages"}
            {favorites.length ? ` · ${favorites.length} starred` : ""}
            {shared.length ? ` · ${shared.length} public` : ""}
          </p>
        )}
      </aside>
    </main>
  );
}
