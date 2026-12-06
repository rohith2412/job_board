"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { JSONContent } from "@tiptap/react";
import type { NoteSummary } from "@/lib/notes";
import { useNotes } from "./NotesContext";
import { PageGlyph } from "./NotesSidebar";
import { usePageRail } from "./sidebar-state";

export type Heading = { level: number; text: string };

// The page's headings, in order, for the outline.
export function headingsOf(doc: JSONContent | null | undefined): Heading[] {
  const out: Heading[] = [];
  const text = (n: JSONContent): string => (n.text ?? "") + (n.content ?? []).map(text).join("");
  for (const n of doc?.content ?? []) {
    if (n.type === "heading") {
      const t = text(n).trim();
      if (t) out.push({ level: Number(n.attrs?.level) || 1, text: t });
    }
  }
  return out.slice(0, 60);
}

const card = "rounded-2xl border border-gray-100 dark:border-zinc-800";
const railButton =
  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-white";

function PanelIcon({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M15 4v16" />
      <path d={open ? "M8 10l2 2-2 2" : "M10 10l-2 2 2 2"} />
    </svg>
  );
}

// A card whose title folds it away.
function Card({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  const { shut, toggleCard } = usePageRail();
  const open = !shut.includes(id);
  return (
    <section className={card}>
      <h2>
        <button
          type="button"
          onClick={() => toggleCard(id)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-4 py-3 text-left text-[17px] font-extrabold tracking-tight text-gray-900 transition-colors hover:bg-gray-50 dark:text-white dark:hover:bg-white/[0.03]"
        >
          {title}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-gray-400 transition-transform dark:text-zinc-500 ${open ? "" : "-rotate-90"}`} aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h2>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

function date(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// The column beside a page on wide screens, like the feed's discovery rail: its outline, the pages inside it
// and its details.
export default function PageRail({ note, headings, words }: { note: NoteSummary; headings: Heading[]; words: number | null }) {
  const router = useRouter();
  const { childrenOf, create } = useNotes();
  const kids = childrenOf(note.id);
  const { hidden, toggleRail } = usePageRail();

  function jump(i: number) {
    const el = document.querySelectorAll(".notes-editor h1, .notes-editor h2, .notes-editor h3")[i];
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 128;
    window.scrollTo({ top, behavior: "smooth" });
  }

  async function addInside() {
    const page = await create({ parent: note.id });
    if (page) router.push(`/notes/${page.id}`);
  }

  if (hidden)
    return (
      <aside aria-label="About this page" className="sticky top-[112px] hidden h-[calc(100vh-112px)] w-14 shrink-0 justify-center pt-3 xl:flex">
        <button type="button" onClick={toggleRail} aria-label="Show page details" title="Show page details" className={railButton}>
          <PanelIcon open={false} />
        </button>
      </aside>
    );

  return (
    <aside aria-label="About this page" className="sticky top-[112px] hidden h-[calc(100vh-112px)] w-[320px] shrink-0 space-y-3 overflow-y-auto px-4 pb-4 pt-3 [scrollbar-width:none] xl:block [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center justify-between pl-1">
        <span className="text-xs font-bold uppercase tracking-[0.08em] text-gray-400 dark:text-zinc-500">About this page</span>
        <button type="button" onClick={toggleRail} aria-label="Minimize page details" title="Minimize" className={railButton}>
          <PanelIcon open />
        </button>
      </div>
      <Card id="outline" title="On this page">
        {headings.length ? (
          <ul className="space-y-0.5">
            {headings.map((h, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => jump(i)}
                  className={`block w-full cursor-pointer truncate rounded-full py-1.5 pr-3 text-left text-[14px] transition-colors hover:bg-gray-100 dark:hover:bg-white/[0.06] ${
                    h.level === 1 ? "pl-3 font-semibold text-gray-900 dark:text-white" : h.level === 2 ? "pl-6 text-gray-700 dark:text-zinc-300" : "pl-9 text-gray-500 dark:text-zinc-400"
                  }`}
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm leading-relaxed text-gray-500 dark:text-zinc-400">Add headings with <kbd className="note-kbd">/</kbd> and they&apos;ll show up here.</p>
        )}
      </Card>

      <Card id="pages" title="Pages inside">
        {kids.length > 0 && (
          <ul className="mb-1 space-y-0.5">
            {kids.map((k) => (
              <li key={k.id}>
                <Link href={`/notes/${k.id}`} className="flex items-center gap-2.5 rounded-full px-3 py-1.5 text-[14px] text-gray-700 transition-colors hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]">
                  <span className="flex w-5 justify-center text-base leading-none text-gray-500" aria-hidden="true">
                    {k.icon || <PageGlyph size={16} board={k.board} />}
                  </span>
                  <span className="truncate">{k.title || "Untitled"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={addInside}
          disabled={Boolean(note.trashedAt)}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-full px-3 py-1.5 text-[14px] font-semibold text-[#1d9bf0] transition-colors hover:bg-[#1d9bf0]/10 disabled:opacity-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add a page inside
        </button>
      </Card>

      <Card id="details" title="Details">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[14px]">
          <dt className="text-gray-500 dark:text-zinc-400">Created</dt>
          <dd className="text-right text-gray-900 dark:text-zinc-100">{date(note.createdAt)}</dd>
          <dt className="text-gray-500 dark:text-zinc-400">Edited</dt>
          <dd className="text-right text-gray-900 dark:text-zinc-100">{date(note.updatedAt)}</dd>
          {words !== null && (
            <>
              <dt className="text-gray-500 dark:text-zinc-400">Words</dt>
              <dd className="text-right text-gray-900 dark:text-zinc-100">{words.toLocaleString()}</dd>
            </>
          )}
          <dt className="text-gray-500 dark:text-zinc-400">Visibility</dt>
          <dd className={`text-right font-semibold ${note.shareId ? "text-[#1d9bf0]" : "text-gray-900 dark:text-zinc-100"}`}>{note.shareId ? "Public link" : "Only you"}</dd>
        </dl>
      </Card>
    </aside>
  );
}
