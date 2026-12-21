"use client";

import { useEffect, useRef, useState } from "react";
import { ROLE_SUGGESTIONS } from "@/lib/job-roles";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";
import { OPTIONAL_COLUMNS, type OptionalColumn } from "./columns";
import { JOB_LEVELS } from "@/lib/job-levels";

const POSTED = [
  { label: "24 hours", value: "1" },
  { label: "7 days", value: "7" },
  { label: "14 days", value: "14" },
  { label: "30 days", value: "30" },
];

export const SHORTCUTS = [
  { keys: ["↑", "↓"], alt: ["k", "j"], what: "Move between rows" },
  { keys: ["a"], alt: ["Space"], what: "Tick applied" },
  { keys: ["s"], what: "Star the company" },
  { keys: ["n"], what: "Write a note" },
  { keys: ["o"], what: "Open the Apply link" },
  { keys: ["Enter"], what: "Open the job page" },
  { keys: ["⌘", "Z"], what: "Undo" },
  { keys: ["⇧", "⌘", "Z"], what: "Redo" },
  { keys: ["Esc"], what: "Leave the row" },
  { keys: ["?"], what: "Show these shortcuts" },
];

const FILTER_KEYS = ["q", "roles", "level", "type", "location", "date", "pay", "starred"];

const button = (on: boolean) =>
  `flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border px-2.5 text-[12.5px] font-medium transition-colors cursor-pointer md:h-9 md:px-3 md:text-[13px] ${
    on
      ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black"
      : "border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 dark:border-white/15 dark:text-zinc-400 dark:hover:border-white/30 dark:hover:text-zinc-100"
  }`;

export default function TrackerToolbar({
  params,
  go,
  countries,
  levels,
  hidden,
  starredCount,
  onUnhide,
  hiddenColumns,
  setColumn,
  showHelp,
  setShowHelp,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: {
  params: Record<string, string>;
  go: (changes: Record<string, string | null>) => void;
  countries: string[];
  levels: string[];
  hidden: string[];
  starredCount: number;
  onUnhide: (company: string) => void;
  hiddenColumns: Set<OptionalColumn>;
  setColumn: (column: OptionalColumn, hidden: boolean) => void;
  showHelp: boolean;
  setShowHelp: (v: boolean) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}) {
  const [query, setQuery] = useState(params.q ?? "");
  const sent = useRef(params.q ?? "");

  // Searching waits for a pause in typing.
  useEffect(() => {
    const q = query.trim();
    if (q === sent.current) return;
    const t = setTimeout(() => {
      sent.current = q;
      go({ q: q || null });
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const hasFilters = FILTER_KEYS.some((k) => params[k]);
  const roleLabel = (q: string) => ROLE_SUGGESTIONS.find((r) => r.q === q)?.label ?? q;
  const datePicked = POSTED.find((p) => p.value === params.date);
  const exportQuery = new URLSearchParams(Object.entries(params).filter(([k]) => k !== "page")).toString();

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <label className="relative w-full sm:w-60">
        <span className="sr-only">Search jobs</span>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, skill or company"
          className="h-9 w-full border border-gray-200 bg-white pl-9 pr-3 text-[13px] text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#121214] dark:text-zinc-100 dark:focus:border-white"
        />
      </label>
      {/* Phones: the filters sit on one line that scrolls sideways. Wider screens: they wrap in place. */}
      <div className="-mx-4 flex w-[calc(100%+2rem)] gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:contents">
      <FilterMenu
        label="Role"
        picked={splitMulti(params.roles).map(roleLabel)}
        options={ROLE_SUGGESTIONS.map((r) => ({ label: r.label, on: splitMulti(params.roles).includes(r.q), pick: () => go({ roles: toggleMulti(params.roles ?? null, r.q) }) }))}
        onClear={() => go({ roles: null })}
      />
      <FilterMenu
        label="Level"
        picked={splitMulti(params.level)}
        options={JOB_LEVELS.map((l) => ({ label: l, on: splitMulti(params.level).includes(l), pick: () => go({ level: toggleMulti(params.level ?? null, l) }) }))}
        onClear={() => go({ level: null })}
      />
      <FilterMenu
        label="Job type"
        picked={splitMulti(params.type)}
        options={levels.map((l) => ({ label: l, on: splitMulti(params.type).includes(l), pick: () => go({ type: toggleMulti(params.type ?? null, l) }) }))}
        onClear={() => go({ type: null })}
      />
      <FilterMenu
        label="Location"
        picked={splitMulti(params.location)}
        options={countries.map((c) => ({ label: c, on: splitMulti(params.location).includes(c), pick: () => go({ location: toggleMulti(params.location ?? null, c) }) }))}
        onClear={() => go({ location: null })}
      />
      <FilterMenu
        label="Posted"
        single
        picked={datePicked ? [datePicked.label] : []}
        options={POSTED.map((p) => ({ label: p.label, on: params.date === p.value, pick: () => go({ date: params.date === p.value ? null : p.value }) }))}
        onClear={() => go({ date: null })}
      />
      <button onClick={() => go({ pay: params.pay === "1" ? null : "1" })} aria-pressed={params.pay === "1"} className={button(params.pay === "1")}>
        Salary listed
      </button>
      {(starredCount > 0 || params.starred === "1") && (
        <button onClick={() => go({ starred: params.starred === "1" ? null : "1" })} aria-pressed={params.starred === "1"} className={button(params.starred === "1")}>
          <StarIcon filled={params.starred === "1"} />
          Starred
        </button>
      )}
      {hasFilters && (
        <button
          onClick={() => {
            setQuery("");
            sent.current = "";
            go(Object.fromEntries(FILTER_KEYS.map((k) => [k, null])));
          }}
          className="h-8 shrink-0 whitespace-nowrap px-2 text-[12.5px] font-medium text-gray-500 underline-offset-4 md:h-9 md:text-[13px] hover:text-gray-900 hover:underline cursor-pointer dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Clear filters
        </button>
      )}
      </div>

      <div className="ml-auto hidden items-center gap-2 md:flex">
        <div className="flex">
          <button onClick={onUndo} disabled={!canUndo} aria-label="Undo" title="Undo (⌘Z)" className={`${button(false)} border-r-0 px-2.5 disabled:cursor-default disabled:opacity-35 disabled:hover:border-gray-200 disabled:hover:text-gray-600 dark:disabled:hover:border-white/15 dark:disabled:hover:text-zinc-400`}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 14L4 9l5-5" />
              <path d="M4 9h10.5a5.5 5.5 0 010 11H11" />
            </svg>
          </button>
          <button onClick={onRedo} disabled={!canRedo} aria-label="Redo" title="Redo (⇧⌘Z)" className={`${button(false)} px-2.5 disabled:cursor-default disabled:opacity-35 disabled:hover:border-gray-200 disabled:hover:text-gray-600 dark:disabled:hover:border-white/15 dark:disabled:hover:text-zinc-400`}>
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 14l5-5-5-5" />
              <path d="M20 9H9.5a5.5 5.5 0 000 11H13" />
            </svg>
          </button>
        </div>
        <ViewMenu params={params} go={go} hidden={hidden} onUnhide={onUnhide} hiddenColumns={hiddenColumns} setColumn={setColumn} />
        <a
          href={`/api/tracker/export${exportQuery ? `?${exportQuery}` : ""}`}
          download
          title="Download this view as a CSV file (opens in Excel or Google Sheets)"
          className={button(false)}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          Export
        </a>
        <Popover
          open={showHelp}
          setOpen={setShowHelp}
          align="right"
          trigger={(toggle) => (
            <button onClick={toggle} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" className={`${button(showHelp)} hidden px-2.5 md:flex`}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2.5" y="6" width="19" height="12" rx="1" />
                <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
              </svg>
            </button>
          )}
        >
          <div className="w-72 p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">Keyboard shortcuts</p>
            <ul className="space-y-1.5">
              {SHORTCUTS.map((s) => (
                <li key={s.what} className="flex items-center justify-between gap-3 text-[13px] text-gray-700 dark:text-zinc-300">
                  <span>{s.what}</span>
                  <span className="flex shrink-0 gap-1">
                    {[...s.keys, ...(s.alt ?? [])].map((k) => (
                      <kbd key={k} className="min-w-[22px] border border-gray-200 bg-gray-50 px-1.5 py-px text-center font-sans text-[11px] text-gray-600 dark:border-white/15 dark:bg-white/5 dark:text-zinc-300">
                        {k}
                      </kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Popover>
      </div>
    </div>
  );
}

function ViewMenu({
  params,
  go,
  hidden,
  onUnhide,
  hiddenColumns,
  setColumn,
}: {
  params: Record<string, string>;
  go: (changes: Record<string, string | null>) => void;
  hidden: string[];
  onUnhide: (company: string) => void;
  hiddenColumns: Set<OptionalColumn>;
  setColumn: (column: OptionalColumn, hidden: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const grouped = params.split !== "1";
  return (
    <Popover
      open={open}
      setOpen={setOpen}
      align="right"
      trigger={(toggle) => (
        <button onClick={toggle} aria-expanded={open} className={button(open)}>
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
          View
        </button>
      )}
    >
      <div className="w-72 py-1">
        <MenuHeading>Columns</MenuHeading>
        {OPTIONAL_COLUMNS.map((c) => (
          <MenuCheck key={c.key} label={c.label} on={!hiddenColumns.has(c.key)} onClick={() => setColumn(c.key, !hiddenColumns.has(c.key))} />
        ))}
        <div className="my-1 border-t border-gray-100 dark:border-white/10" />
        <MenuCheck
          label="One row per role"
          hint="The same role in several cities shows once."
          on={grouped}
          onClick={() => go({ split: grouped ? "1" : null })}
        />
        <div className="my-1 border-t border-gray-100 dark:border-white/10" />
        <MenuHeading>Hidden companies</MenuHeading>
        {hidden.length === 0 ? (
          <p className="px-3 pb-2 text-[12px] leading-relaxed text-gray-500 dark:text-zinc-400">None. Hide a company from its row to stop seeing its jobs.</p>
        ) : (
          <ul className="max-h-48 overflow-y-auto">
            {hidden.map((c) => (
              <li key={c} className="flex items-center justify-between gap-2 px-3 py-1.5 text-[13px] text-gray-700 dark:text-zinc-300">
                <span className="truncate">{c}</span>
                <button onClick={() => onUnhide(c)} className="shrink-0 text-[12px] font-medium text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline cursor-pointer dark:text-zinc-400 dark:hover:text-zinc-100">
                  Show again
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Popover>
  );
}

function MenuHeading({ children }: { children: React.ReactNode }) {
  return <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">{children}</p>;
}

function MenuCheck({ label, hint, on, onClick, round = false }: { label: string; hint?: string; on: boolean; onClick: () => void; round?: boolean }) {
  return (
    <button onClick={onClick} aria-pressed={on} className="flex w-full items-start gap-2.5 px-3 py-2 text-left text-[13px] text-gray-700 transition-colors hover:bg-gray-50 cursor-pointer dark:text-zinc-300 dark:hover:bg-white/5">
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${round ? "rounded-full" : ""} ${
          on ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black" : "border-gray-300 dark:border-white/25"
        }`}
      >
        {on && (
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5L20 7" />
          </svg>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate">{label}</span>
        {hint && <span className="block text-[12px] text-gray-500 dark:text-zinc-400">{hint}</span>}
      </span>
    </button>
  );
}

function FilterMenu({
  label,
  picked,
  options,
  onClear,
  single = false,
}: {
  label: string;
  picked: string[];
  options: { label: string; on: boolean; pick: () => void }[];
  onClear: () => void;
  single?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const active = picked.length > 0;
  const summary = !active ? label : picked.length === 1 ? `${label}: ${picked[0]}` : `${label}: ${picked.length}`;
  return (
    <Popover
      open={open}
      setOpen={setOpen}
      trigger={(toggle) => (
        <button onClick={toggle} aria-expanded={open} aria-haspopup="true" className={`${button(active)} max-w-[220px]`}>
          <span className="truncate">{summary}</span>
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}
    >
      <div className="max-h-72 w-56 overflow-y-auto py-1">
        {options.map((o) => (
          <MenuCheck
            key={o.label}
            label={o.label}
            on={o.on}
            round={single}
            onClick={() => {
              o.pick();
              if (single) setOpen(false);
            }}
          />
        ))}
        {active && (
          <button
            onClick={() => {
              onClear();
              setOpen(false);
            }}
            className="mt-1 w-full border-t border-gray-100 px-3 py-2 text-left text-[13px] text-gray-500 hover:text-gray-900 cursor-pointer dark:border-white/10 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Clear {label.toLowerCase()}
          </button>
        )}
      </div>
    </Popover>
  );
}

// A button with a panel under it that closes on an outside click or Escape.
function Popover({
  open,
  setOpen,
  trigger,
  children,
  align = "left",
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  trigger: (toggle: () => void) => React.ReactNode;
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open, setOpen]);
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen(!open))}
      {open && (
        <>
          {/* Phones: the menu rises from the bottom of the screen over a dimmed page. */}
          <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-50 bg-black/40 md:hidden" />
          <div
            className={`fixed inset-x-0 bottom-0 z-50 max-h-[70dvh] overflow-y-auto border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl [&>*]:w-full md:absolute md:inset-x-auto md:bottom-auto md:top-full md:mt-1 md:max-h-none md:overflow-visible md:border md:pb-0 md:shadow-lg md:shadow-black/5 md:[&>*]:w-auto dark:border-white/15 dark:bg-[#1a1a1d] ${
              align === "right" ? "md:right-0" : "md:left-0"
            }`}
          >
            {children}
          </div>
        </>
      )}
    </div>
  );
}

export function StarIcon({ filled, size = 13, className }: { filled: boolean; size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" width={size} height={size} className={className} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />
    </svg>
  );
}
