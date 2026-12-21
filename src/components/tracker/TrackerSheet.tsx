"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { TrackerJob } from "@/lib/data";
import type { TrackerMark, TrackerPrefsView } from "@/lib/tracker";
import { seasonOf, TRACKER_NOTE_MAX, TRACKER_STATUSES, type TrackerStatus } from "@/lib/tracker-status";
import { prettyLocation } from "@/lib/place-names";
import { formatSalary } from "@/lib/utils";
import { timeAgo } from "@/components/feed/time";
import TrackerToolbar, { StarIcon } from "./TrackerToolbar";
import { OPTIONAL_COLUMNS, useHiddenColumns, type OptionalColumn } from "./columns";

type Row = TrackerJob & { logo: string };
type PrefAction = "hide" | "unhide" | "star" | "unstar";

// One color per stage, shown as a small dot beside its name.
const STATUS_DOT: Record<string, string> = {
  applied: "bg-sky-500",
  oa: "bg-amber-500",
  interview: "bg-violet-500",
  offer: "bg-emerald-500",
  rejected: "bg-gray-400 dark:bg-zinc-500",
};

const NO_MARK: TrackerMark = { status: "", note: "" };
const LAST_SEEN_KEY = "tracker:lastSeen";
// The sheet's narrowest width with every column showing; hiding a column takes its width off.
const SHEET_MIN_WIDTH = 1168;

// When this browser last opened the tracker, read once per page load (and the visit recorded), so rows posted since
// then get a "New" label that stays put while you filter and page through the sheet.
let seenBefore: number | null | undefined;
function readLastSeen() {
  if (seenBefore === undefined) {
    seenBefore = Number(localStorage.getItem(LAST_SEEN_KEY)) || null;
    localStorage.setItem(LAST_SEEN_KEY, String(Date.now()));
  }
  return seenBefore;
}
const noSubscribe = () => () => {};

function typingIn(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
}

export default function TrackerSheet({
  rows,
  total,
  page,
  pageSize,
  marks: initialMarks,
  counts: initialCounts,
  params,
  prefs,
  countries,
  levels,
  now,
}: {
  rows: Row[];
  total: number;
  page: number;
  pageSize: number;
  marks: Record<string, TrackerMark>;
  counts: Record<string, number>;
  params: Record<string, string>;
  prefs: TrackerPrefsView;
  countries: string[];
  levels: string[];
  now: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [marks, setMarks] = useState(initialMarks);
  const [starred, setStarred] = useState(() => new Set(prefs.starred));
  const [hiddenNow, setHiddenNow] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState("");
  // The job whose Apply link was just opened: on coming back, we ask whether they applied.
  const [askAbout, setAskAbout] = useState<Row | null>(null);
  const opened = useRef<Row | null>(null);
  const rowEls = useRef(new Map<string, HTMLTableRowElement>());
  const lastSeen = useSyncExternalStore(noSubscribe, readLastSeen, () => null);
  const [hiddenColumns, setColumn] = useHiddenColumns();
  // Undo and redo: every change to statuses, notes and companies, newest last.
  const [past, setPast] = useState<Step[]>([]);
  const [future, setFuture] = useState<Step[]>([]);
  const [notice, setNotice] = useState<{ text: string; at: number; undoable: boolean } | null>(null);

  // A fresh page from the server brings its own rows, marks, counts and company choices.
  const [shown, setShown] = useState({ rows, initialMarks, initialCounts, prefs });
  if (shown.rows !== rows || shown.initialMarks !== initialMarks || shown.initialCounts !== initialCounts || shown.prefs !== prefs) {
    setShown({ rows, initialMarks, initialCounts, prefs });
    setMarks(initialMarks);
    setStarred(new Set(prefs.starred));
    setHiddenNow([]);
    if (shown.rows !== rows) {
      setActive(-1);
      setOpenNote(null);
    }
  }

  const visible = rows.filter((r) => !hiddenNow.includes(r.company));
  // The stage counts cover every job you've marked; changes made on this page are added on top as you make them.
  let counts = initialCounts;
  for (const [slug, mark] of Object.entries(marks)) counts = shift(counts, initialMarks[slug]?.status ?? "", mark.status);
  const show = (c: OptionalColumn) => !hiddenColumns.has(c);
  const columnCount = 5 + OPTIONAL_COLUMNS.filter((c) => show(c.key)).length;
  const minWidth = SHEET_MIN_WIDTH - OPTIONAL_COLUMNS.filter((c) => !show(c.key)).reduce((sum, c) => sum + c.width, 0);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const back = () => {
      if (document.visibilityState === "visible" && opened.current) {
        setAskAbout(opened.current);
        opened.current = null;
      }
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, []);

  function go(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params);
    if (!("page" in changes)) next.delete("page");
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    startTransition(() => router.push(qs ? `/tracker?${qs}` : "/tracker", { scroll: false }));
  }

  async function post(url: string, body: unknown) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    return Boolean(res?.ok);
  }

  const failed = () => setError("Couldn't save that change. Check your connection and try again.");

  // Sets statuses (job → status) and saves them, putting back `before` if saving fails.
  async function putStatuses(after: Record<string, TrackerStatus>, before: Record<string, TrackerStatus>) {
    setMarks((m) => withStatuses(m, after));
    setError("");
    const saved = await Promise.all(
      Object.entries(after).map(([slug, status]) => post("/api/tracker", { slug, status })),
    );
    if (saved.every(Boolean)) return true;
    setMarks((m) => withStatuses(m, before));
    failed();
    return false;
  }

  async function putNote(slug: string, note: string, before: string) {
    setMarks((m) => ({ ...m, [slug]: { ...(m[slug] ?? NO_MARK), note } }));
    setError("");
    if (await post("/api/tracker", { slug, note })) return true;
    setMarks((m) => ({ ...m, [slug]: { ...(m[slug] ?? NO_MARK), note: before } }));
    failed();
    return false;
  }

  async function putCompanies(action: PrefAction, list: string[]) {
    if (!list.length) return true;
    const beforeStarred = starred;
    if (action === "star") setStarred(new Set([...starred, ...list]));
    if (action === "unstar" || action === "hide") setStarred(new Set([...starred].filter((c) => !list.includes(c))));
    if (action === "hide") setHiddenNow((h) => [...h, ...list]);
    if (action === "unhide") setHiddenNow((h) => h.filter((c) => !list.includes(c)));
    setError("");
    if (await post("/api/tracker/prefs", { action, companies: list })) {
      // Hiding, unhiding and starring change which rows the sheet holds and their order.
      startTransition(() => router.refresh());
      return true;
    }
    setStarred(beforeStarred);
    setHiddenNow([]);
    failed();
    return false;
  }

  function record(step: Step) {
    setPast((p) => [...p.slice(-49), step]);
    setFuture([]);
    setNotice({ text: step.label, at: Date.now(), undoable: true });
  }

  async function setStatus(slugs: string[], status: TrackerStatus) {
    const before = Object.fromEntries(slugs.map((s) => [s, (marks[s] ?? NO_MARK).status])) as Record<string, TrackerStatus>;
    const after = Object.fromEntries(slugs.map((s) => [s, status])) as Record<string, TrackerStatus>;
    if (slugs.every((s) => before[s] === status)) return;
    const name = STATUS_NAME[status];
    const one = slugs.length === 1 ? rows.find((r) => r.slug === slugs[0]) : null;
    const label = one ? `“${clip(one.title)}” marked ${name}` : `${slugs.length} jobs marked ${name}`;
    if (await putStatuses(after, before)) record({ label, undo: () => putStatuses(before, after), redo: () => putStatuses(after, before) });
  }

  async function setNote(slug: string, note: string) {
    const before = (marks[slug] ?? NO_MARK).note;
    if (note === before) return;
    const label = note ? (before ? "Note updated" : "Note added") : "Note removed";
    if (await putNote(slug, note, before)) record({ label, undo: () => putNote(slug, before, note), redo: () => putNote(slug, note, before) });
  }

  async function companies(action: PrefAction, names: string[]) {
    const list = [...new Set(names)];
    const wasStarred = list.filter((c) => starred.has(c));
    const label = `${list.length === 1 ? list[0] : `${list.length} companies`} ${{ star: "starred", unstar: "unstarred", hide: "hidden", unhide: "shown again" }[action]}`;
    if (!(await putCompanies(action, list))) return;
    const steps: Record<PrefAction, () => Promise<boolean>> = {
      star: () => putCompanies("unstar", list.filter((c) => !wasStarred.includes(c))),
      unstar: () => putCompanies("star", list),
      hide: async () => (await putCompanies("unhide", list)) && putCompanies("star", wasStarred),
      unhide: () => putCompanies("hide", list),
    };
    record({ label, undo: steps[action], redo: () => putCompanies(action, list) });
  }

  async function undo() {
    const step = past.at(-1);
    if (!step) return;
    setPast((p) => p.slice(0, -1));
    if (await step.undo()) {
      setFuture((f) => [...f, step]);
      setNotice({ text: `Undone: ${step.label}`, at: Date.now(), undoable: false });
    }
  }

  async function redo() {
    const step = future.at(-1);
    if (!step) return;
    setFuture((f) => f.slice(0, -1));
    if (await step.redo()) {
      setPast((p) => [...p, step]);
      setNotice({ text: `Redone: ${step.label}`, at: Date.now(), undoable: true });
    }
  }

  function openApply(row: Row) {
    if (!row.link || row.closed) return;
    if (!(marks[row.slug] ?? NO_MARK).status) opened.current = row;
    window.open(row.link, "_blank", "noopener,noreferrer");
  }

  // Keyboard control of the sheet on wide screens (the list is in the toolbar's shortcuts panel).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // ⌘Z / Ctrl+Z undoes, ⇧⌘Z / Ctrl+Y redoes. In a text box they're left to the box.
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !typingIn(e.target)) {
        const key = e.key.toLowerCase();
        if (key === "z" || (key === "y" && e.ctrlKey)) {
          e.preventDefault();
          if (key === "y" || e.shiftKey) redo();
          else undo();
          return;
        }
      }
      if (e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
      if (window.matchMedia("(max-width: 767px)").matches) return;
      if (e.key === "?") {
        setShowHelp(!showHelp);
        return;
      }
      if (e.key === "Escape") {
        setActive(-1);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        setActive((a) => Math.min(visible.length - 1, a + 1));
        return;
      }
      if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        return;
      }
      const row = visible[active];
      if (!row) return;
      const mark = marks[row.slug] ?? NO_MARK;
      if (e.key === "a" || e.key === " ") {
        e.preventDefault();
        setStatus([row.slug], mark.status ? "" : "applied");
      } else if (e.key === "s") companies(starred.has(row.company) ? "unstar" : "star", [row.company]);
      else if (e.key === "n") {
        e.preventDefault();
        setOpenNote(row.slug);
      } else if (e.key === "o") openApply(row);
      else if (e.key === "Enter") router.push(`/jobs/${row.slug}`);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const row = visible[active];
    if (row) rowEls.current.get(row.slug)?.scrollIntoView({ block: "nearest" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const status = params.status ?? "";
  const sort = params.sort ?? "new";
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = ["q", "roles", "level", "type", "location", "date", "pay", "starred"].some((k) => params[k]);

  const tabs = [
    { value: "", label: "All jobs", count: null as number | null },
    { value: "none", label: "Not applied", count: null },
    { value: "mine", label: "My applications", count: counts.mine ?? 0 },
    ...TRACKER_STATUSES.map((s) => ({ value: s.value as string, label: s.label, count: counts[s.value] ?? 0 })),
  ];

  return (
    <div className="px-4 pb-24 pt-4 sm:px-6">
      <div className="flex items-baseline justify-between gap-6">
        <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-zinc-100">Job tracker</h1>
        <p className="text-sm tabular-nums text-gray-500 dark:text-zinc-400">
          <span className="font-semibold text-gray-900 dark:text-zinc-100">{total.toLocaleString()}</span>{" "}
          {params.split === "1" ? (total === 1 ? "job" : "jobs") : total === 1 ? "role" : "roles"}
        </p>
      </div>

      {/* Stage tabs: both a filter and a count of where your applications stand. */}
      <nav aria-label="Application stage" className="mt-2 -mx-4 overflow-x-auto border-b border-gray-200 px-4 sm:mx-0 sm:px-0 dark:border-white/10">
        <ul className="flex min-w-max gap-5">
          {tabs.map((t) => {
            const on = status === t.value;
            return (
              <li key={t.value || "all"}>
                <button
                  onClick={() => go({ status: t.value || null })}
                  aria-current={on ? "page" : undefined}
                  className={`-mb-px flex items-center gap-1.5 border-b-2 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    on
                      ? "border-gray-900 text-gray-900 dark:border-white dark:text-white"
                      : "border-transparent text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  {STATUS_DOT[t.value] && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.value]}`} />}
                  {t.label}
                  {t.count !== null && <span className="tabular-nums text-gray-400 dark:text-zinc-500">{t.count}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <TrackerToolbar
        params={params}
        go={go}
        countries={countries}
        levels={levels}
        hidden={prefs.hidden}
        starredCount={starred.size}
        onUnhide={(c) => companies("unhide", [c])}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={undo}
        onRedo={redo}
        hiddenColumns={hiddenColumns}
        setColumn={setColumn}
        showHelp={showHelp}
        setShowHelp={setShowHelp}
      />

      {error && (
        <p role="alert" className="mt-3 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      <div className={`mt-3 transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending || undefined}>
        {visible.length === 0 ? (
          <Empty status={status} hasFilters={hasFilters} onReset={() => go({ q: null, roles: null, level: null, type: null, location: null, date: null, pay: null, starred: null })} />
        ) : (
          <>
            {/* Wide screens: the sheet scrolls inside its frame, header row and company column pinned. */}
            <div className="hidden max-h-[calc(100dvh-var(--header-h)-170px)] min-h-[420px] overflow-auto border border-gray-200 md:block dark:border-white/10">
              <table className="w-full table-fixed border-separate border-spacing-0 text-[13px]" style={{ minWidth }}>
                <thead>
                  <tr className="text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    <Th className="sticky left-0 z-30 w-[36px] px-0 text-center" title="Applied">
                      <span className="sr-only">Applied</span>
                      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mx-auto">
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                    </Th>
                    <Th className="sticky left-[36px] z-30 w-[168px]">
                      <SortButton label="Company" active={sort === "company" || sort === "-company"} desc={sort === "-company"} onClick={() => go({ sort: sort === "company" ? "-company" : "company" })} />
                    </Th>
                    <Th>Role</Th>
                    {show("location") && <Th className="w-[136px]">Location</Th>}
                    {show("level") && <Th className="w-[88px]">Level</Th>}
                    {show("pay") && <Th className="w-[120px]">Pay</Th>}
                    {show("posted") && (
                      <Th className="w-[72px]">
                        <SortButton label="Posted" active={sort === "new" || sort === "old"} desc={sort !== "old"} onClick={() => go({ sort: sort === "old" ? null : "old" })} />
                      </Th>
                    )}
                    <Th className="w-[156px]">Status</Th>
                    {show("note") && <Th className="w-[44px] px-0 text-center">Note</Th>}
                    <Th className="w-[88px]">
                      <span className="sr-only">Apply</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((row, i) => {
                    const mark = marks[row.slug] ?? NO_MARK;
                    const done = Boolean(mark.status);
                    const isNew = lastSeen !== null && row.createdAt && new Date(row.createdAt).getTime() > lastSeen;
                    const season = seasonOf(row.title);
                    const isStarred = starred.has(row.company);
                    const tone: keyof typeof TONE = i === active ? "active" : "normal";
                    return (
                      <Fragment key={row.slug}>
                        <tr
                          ref={(el) => {
                            if (el) rowEls.current.set(row.slug, el);
                            else rowEls.current.delete(row.slug);
                          }}
                          onMouseDown={() => setActive(i)}
                          className={`group ${row.closed ? "text-gray-400 dark:text-zinc-500" : "text-gray-700 dark:text-zinc-300"}`}
                        >
                          <Td tone={tone} className={`sticky left-0 z-10 px-0 text-center ${i === active ? "shadow-[inset_2px_0_0_0_#111827] dark:shadow-[inset_2px_0_0_0_#fff]" : ""}`}>
                            <AppliedToggle checked={done} label={`Applied to ${row.title} at ${row.company}`} onChange={(v) => setStatus([row.slug], v ? "applied" : "")} />
                          </Td>
                          <Td tone={tone} className="sticky left-[36px] z-10">
                            <span className="flex min-w-0 items-center gap-2">
                              <Logo src={row.logo} name={row.company} />
                              <span className="min-w-0 flex-1 truncate font-medium text-gray-900 dark:text-zinc-100" title={row.company}>
                                {row.company}
                              </span>
                              <button
                                onClick={() => companies(isStarred ? "unstar" : "star", [row.company])}
                                aria-label={isStarred ? `Unstar ${row.company}` : `Star ${row.company}`}
                                aria-pressed={isStarred}
                                title={isStarred ? "Starred: new roles from this company go to the top" : "Star: put this company's new roles at the top"}
                                className={`h-6 w-6 shrink-0 items-center justify-center cursor-pointer ${
                                  isStarred ? "flex text-amber-500" : "hidden text-gray-400 hover:text-gray-900 group-focus-within:flex group-hover:flex dark:hover:text-zinc-100"
                                }`}
                              >
                                <StarIcon filled={isStarred} />
                              </button>
                              <button
                                onClick={() => companies("hide", [row.company])}
                                aria-label={`Hide ${row.company}`}
                                title="Hide this company's jobs (bring them back from View)"
                                className="hidden h-6 w-6 shrink-0 items-center justify-center text-gray-400 hover:text-gray-900 group-focus-within:flex group-hover:flex cursor-pointer dark:hover:text-zinc-100"
                              >
                                <EyeOffIcon />
                              </button>
                            </span>
                          </Td>
                          <Td tone={tone}>
                            <span className="flex min-w-0 items-center gap-2">
                              <Link href={`/jobs/${row.slug}`} className="truncate hover:underline hover:underline-offset-2" title={row.title}>
                                {row.title}
                              </Link>
                              {season && <span className="shrink-0 border border-gray-200 px-1.5 py-px text-[11px] text-gray-500 dark:border-white/15 dark:text-zinc-400">{season}</span>}
                              {isNew && <span className="shrink-0 bg-gray-900 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-white dark:bg-white dark:text-black">New</span>}
                            </span>
                          </Td>
                          {show("location") && (
                            <Td tone={tone}>
                              <Places locations={row.locations} />
                            </Td>
                          )}
                          {show("level") && (
                            <Td tone={tone} className="whitespace-nowrap">
                              {row.experienceType}
                            </Td>
                          )}
                          {show("pay") && (
                            <Td tone={tone}>
                              <span className="block truncate" title={row.salary}>
                                {row.salary ? formatSalary(row.salary) : <Dash />}
                              </span>
                            </Td>
                          )}
                          {show("posted") && (
                            <Td tone={tone} className="whitespace-nowrap tabular-nums" suppressHydrationWarning>
                              {row.createdAt ? timeAgo(row.createdAt, now) : <Dash />}
                            </Td>
                          )}
                          <Td tone={tone}>
                            <StatusSelect value={mark.status} onChange={(v) => setStatus([row.slug], v)} label={`Status for ${row.title}`} />
                          </Td>
                          {show("note") && (
                            <Td tone={tone} className="px-0 text-center">
                              <NoteButton has={Boolean(mark.note)} open={openNote === row.slug} onClick={() => setOpenNote(openNote === row.slug ? null : row.slug)} />
                            </Td>
                          )}
                          <Td tone={tone}>
                            <ApplyLink
                              row={row}
                              onOpen={() => {
                                if (!done) opened.current = row;
                              }}
                            />
                          </Td>
                        </tr>
                        {openNote === row.slug && (
                          <tr>
                            <td colSpan={columnCount} className="border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                              <NoteEditor
                                initial={mark.note}
                                onCancel={() => setOpenNote(null)}
                                onSave={(note) => {
                                  setNote(row.slug, note);
                                  setOpenNote(null);
                                }}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Phones: a dense list, two short lines per job, so a screen holds a dozen or more. */}
            <ul className="-mx-4 border-y border-gray-200 md:hidden dark:border-white/10">
              {visible.map((row) => {
                const mark = marks[row.slug] ?? NO_MARK;
                const done = Boolean(mark.status);
                const isNew = lastSeen !== null && row.createdAt && new Date(row.createdAt).getTime() > lastSeen;
                const places =
                  row.locations.length > 1 ? `${prettyLocation(row.locations[0])} +${row.locations.length - 1}` : row.locations[0] ? prettyLocation(row.locations[0]) : "";
                const isStarred = starred.has(row.company);
                return (
                  <li key={row.slug} className="border-b border-gray-100 last:border-b-0 dark:border-white/[0.06]">
                    <div className="flex items-center gap-2.5 py-1.5 pl-1 pr-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                        <AppliedToggle checked={done} label={`Applied to ${row.title} at ${row.company}`} onChange={(v) => setStatus([row.slug], v ? "applied" : "")} />
                      </span>
                      <Logo src={row.logo} name={row.company} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <Link
                            href={`/jobs/${row.slug}`}
                            className={`min-w-0 flex-1 truncate text-[13px] font-medium leading-5 ${
                              row.closed ? "text-gray-400 line-through decoration-gray-300 dark:text-zinc-500 dark:decoration-zinc-600" : "text-gray-900 dark:text-zinc-100"
                            }`}
                          >
                            {isNew && <span aria-label="New" className="mr-1.5 inline-block h-1.5 w-1.5 -translate-y-px rounded-full bg-emerald-500 align-middle" />}
                            {row.title}
                          </Link>
                          <span className="shrink-0 text-[11px] tabular-nums text-gray-400 dark:text-zinc-500" suppressHydrationWarning>
                            {row.createdAt && timeAgo(row.createdAt, now)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11.5px] leading-[18px] text-gray-500 dark:text-zinc-400">
                          <span className="min-w-0 flex-1 truncate">
                            {isStarred && <StarIcon filled size={10} className="mr-1 inline -translate-y-px text-amber-500" />}
                            <span className="font-medium text-gray-700 dark:text-zinc-300">{row.company}</span>
                            {places && ` · ${places}`}
                            {row.salary && <span className="text-emerald-700 dark:text-emerald-400">{` · ${formatSalary(row.salary)}`}</span>}
                          </span>
                          <MiniStatus
                            value={mark.status}
                            hasNote={Boolean(mark.note)}
                            label={`Status for ${row.title}`}
                            onChange={(v) => setStatus([row.slug], v)}
                            onNote={() => setOpenNote(openNote === row.slug ? null : row.slug)}
                          />
                        </div>
                      </div>
                      <MiniApply
                        row={row}
                        onOpen={() => {
                          if (!done) opened.current = row;
                        }}
                      />
                    </div>
                    {openNote === row.slug && (
                      <div className="pb-3 pl-[86px] pr-4">
                        <NoteEditor
                          initial={mark.note}
                          onCancel={() => setOpenNote(null)}
                          onSave={(note) => {
                            setNote(row.slug, note);
                            setOpenNote(null);
                          }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {total > 0 && (
        <div className="mt-4 flex items-center justify-between gap-4 text-sm text-gray-500 dark:text-zinc-400">
          <p className="tabular-nums">
            {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}
          </p>
          <div className="flex items-center gap-2">
            <PageButton disabled={page <= 1} onClick={() => go({ page: page > 2 ? String(page - 1) : null })}>
              Previous
            </PageButton>
            <span className="tabular-nums">
              Page {page} of {pages.toLocaleString()}
            </span>
            <PageButton disabled={page >= pages} onClick={() => go({ page: String(page + 1) })}>
              Next
            </PageButton>
          </div>
        </div>
      )}

      {/* What just changed, with a way back. Screen readers hear it through the live region below. */}
      {notice && (
        <div
          key={notice.at}
          className="fixed bottom-3 left-3 right-3 z-40 flex h-11 items-center gap-4 border border-gray-900 bg-gray-900 pl-4 pr-1.5 text-[13px] text-white shadow-[0_16px_40px_-12px_rgba(0,0,0,0.45)] md:bottom-6 md:left-6 md:right-auto md:max-w-sm dark:border-white/15 dark:bg-[#18181b]"
        >
          <span className="min-w-0 flex-1 truncate">{notice.text}</span>
          {notice.undoable && past.length > 0 && (
            <button onClick={undo} className="h-8 shrink-0 px-3 font-semibold text-white underline-offset-4 hover:bg-white/10 hover:underline cursor-pointer">
              Undo
            </button>
          )}
          <button onClick={() => setNotice(null)} aria-label="Dismiss" className="flex h-8 w-8 shrink-0 items-center justify-center text-white/60 hover:text-white cursor-pointer">
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {notice?.text ?? ""}
      </p>

      {askAbout && (
        <div
          role="dialog"
          aria-label="Did you apply?"
          className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md border border-gray-200 bg-white p-4 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.3)] md:inset-x-auto md:bottom-6 md:right-6 md:w-96 dark:border-white/10 dark:bg-[#1a1a1d]"
        >
          <p className="text-sm text-gray-900 dark:text-zinc-100">
            Did you apply to <span className="font-semibold">{askAbout.title}</span> at {askAbout.company}?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                setStatus([askAbout.slug], "applied");
                setAskAbout(null);
              }}
              className="flex-1 bg-gray-900 px-3 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer dark:bg-white dark:text-black"
            >
              Yes, mark applied
            </button>
            <button
              onClick={() => setAskAbout(null)}
              className="flex-1 border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 cursor-pointer dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
            >
              Not yet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type Step = { label: string; undo: () => Promise<boolean>; redo: () => Promise<boolean> };

const STATUS_NAME: Record<string, string> = { "": "not applied", ...Object.fromEntries(TRACKER_STATUSES.map((s) => [s.value, s.label])) };

const clip = (text: string) => (text.length > 40 ? `${text.slice(0, 38)}…` : text);

function withStatuses(marks: Record<string, TrackerMark>, statuses: Record<string, TrackerStatus>) {
  const next = { ...marks };
  for (const [slug, status] of Object.entries(statuses)) next[slug] = { ...(next[slug] ?? NO_MARK), status };
  return next;
}

function shift(counts: Record<string, number>, from: string, to: string) {
  if (from === to) return counts;
  const next = { ...counts };
  if (from) {
    next[from] = Math.max(0, (next[from] ?? 0) - 1);
    if (!to) next.mine = Math.max(0, (next.mine ?? 0) - 1);
  }
  if (to) {
    next[to] = (next[to] ?? 0) + 1;
    if (!from) next.mine = (next.mine ?? 0) + 1;
  }
  return next;
}

function Th({ children, className = "", title }: { children?: React.ReactNode; className?: string; title?: string }) {
  return (
    <th scope="col" title={title} className={`sticky top-0 z-20 border-b border-gray-200 bg-gray-50 px-3 py-2.5 font-semibold dark:border-white/10 dark:bg-[#141417] ${className}`}>
      {children}
    </th>
  );
}

const TONE = {
  normal: "bg-white group-hover:bg-gray-50 dark:bg-[#121214] dark:group-hover:bg-[#1a1a1d]",
  active: "bg-gray-50 dark:bg-[#1a1a1d]",
};

function Td({
  children,
  className = "",
  tone = "normal",
  suppressHydrationWarning,
}: {
  children?: React.ReactNode;
  className?: string;
  tone?: keyof typeof TONE;
  suppressHydrationWarning?: boolean;
}) {
  return (
    <td suppressHydrationWarning={suppressHydrationWarning} className={`max-w-0 border-b border-gray-100 px-3 py-1.5 dark:border-white/[0.06] ${TONE[tone]} ${className}`}>
      {children}
    </td>
  );
}

function Places({ locations }: { locations: string[] }) {
  if (!locations.length) return <Dash />;
  const [first, ...rest] = locations;
  return (
    <span className="flex min-w-0 items-center gap-1.5" title={locations.map(prettyLocation).join("\n")}>
      <span className="truncate">{prettyLocation(first)}</span>
      {rest.length > 0 && <span className="shrink-0 text-[12px] font-medium text-gray-500 dark:text-zinc-400">+{rest.length}</span>}
    </span>
  );
}

function Dash() {
  return <span className="text-gray-300 dark:text-zinc-600">—</span>;
}

function SortButton({ label, active, desc, onClick }: { label: string; active: boolean; desc: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer ${active ? "text-gray-900 dark:text-zinc-100" : "hover:text-gray-900 dark:hover:text-zinc-100"}`}
    >
      {label}
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={active ? "" : "opacity-30"}>
        {desc ? <path d="M12 5v14M6 13l6 6 6-6" /> : <path d="M12 19V5M6 11l6-6 6 6" />}
      </svg>
    </button>
  );
}

// The "applied" tick: a circle, so it reads differently from the square selection box beside it.
function AppliedToggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border align-middle transition-colors cursor-pointer ${
        checked
          ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black"
          : "border-gray-300 text-transparent hover:border-gray-500 hover:text-gray-400 dark:border-zinc-600 dark:hover:border-zinc-400 dark:hover:text-zinc-500"
      }`}
    >
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12l5 5L20 7" />
      </svg>
    </button>
  );
}

function StatusSelect({ value, onChange, label }: { value: TrackerStatus; onChange: (v: TrackerStatus) => void; label: string }) {
  return (
    <span className="relative inline-flex items-center">
      <span aria-hidden="true" className={`pointer-events-none absolute left-[9px] h-1.5 w-1.5 rounded-full ${STATUS_DOT[value] ?? "border border-gray-300 dark:border-zinc-600"}`} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TrackerStatus)}
        aria-label={label}
        className={`h-8 w-[128px] cursor-pointer appearance-none border bg-transparent pl-[22px] pr-[22px] text-[13px] focus:outline-none ${
          value ? "border-gray-300 font-medium text-gray-900 dark:border-white/20 dark:text-zinc-100" : "border-gray-200 text-gray-500 dark:border-white/10 dark:text-zinc-400"
        } focus:border-gray-900 dark:focus:border-white`}
      >
        <option value="">Not applied</option>
        {TRACKER_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-[7px] text-gray-400">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}

// The phone list's status: a word and a dot that open the phone's own picker, which also holds the note.
function MiniStatus({ value, hasNote, label, onChange, onNote }: { value: TrackerStatus; hasNote: boolean; label: string; onChange: (v: TrackerStatus) => void; onNote: () => void }) {
  const name = value ? STATUS_NAME[value] : "Track";
  return (
    <span className="relative inline-flex shrink-0 items-center gap-1">
      {hasNote && (
        <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400 dark:text-zinc-500">
          <path d="M5 3h10l4 4v14H5z" />
          <path d="M9 12h6M9 16h4" />
        </svg>
      )}
      <span
        aria-hidden="true"
        className={`inline-flex h-[18px] items-center gap-1 px-1.5 text-[11px] font-medium ${
          value ? "bg-gray-100 text-gray-800 dark:bg-white/10 dark:text-zinc-100" : "text-gray-400 dark:text-zinc-500"
        }`}
      >
        {value && <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[value]}`} />}
        {name}
        <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </span>
      <select
        value={value}
        aria-label={label}
        onChange={(e) => {
          if (e.target.value === "note") onNote();
          else onChange(e.target.value as TrackerStatus);
        }}
        className="absolute inset-0 -my-2 h-[calc(100%+16px)] w-full cursor-pointer appearance-none opacity-0"
      >
        <option value="">Not applied</option>
        {TRACKER_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
        <option value="note">{hasNote ? "Edit note…" : "Add a note…"}</option>
      </select>
    </span>
  );
}

// The phone list's Apply: an arrow in a square, as wide as a thumb.
function MiniApply({ row, onOpen }: { row: Row; onOpen: () => void }) {
  if (row.closed) return <span className="w-8 shrink-0 text-center text-[10px] font-medium uppercase tracking-wide text-gray-400 dark:text-zinc-500">Closed</span>;
  if (!row.link) return <span className="w-8 shrink-0" />;
  return (
    <a
      href={row.link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      aria-label={`Apply to ${row.title} at ${row.company}`}
      className="flex h-8 w-8 shrink-0 items-center justify-center border border-gray-300 text-gray-900 active:bg-gray-900 active:text-white dark:border-white/25 dark:text-white dark:active:bg-white dark:active:text-black"
    >
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17L17 7M8 7h9v9" />
      </svg>
    </a>
  );
}

function NoteButton({ has, open, onClick }: { has: boolean; open: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={has ? "Edit note" : "Add note"}
      aria-expanded={open}
      title={has ? "Edit note" : "Add note"}
      className={`inline-flex h-8 w-8 items-center justify-center transition-colors cursor-pointer ${
        has || open ? "text-gray-900 dark:text-zinc-100" : "text-gray-300 hover:text-gray-700 dark:text-zinc-600 dark:hover:text-zinc-300"
      } hover:bg-gray-100 dark:hover:bg-white/10`}
    >
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill={has ? "currentColor" : "none"} fillOpacity={has ? 0.12 : 0} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 3h10l4 4v14H5z" />
        <path d="M9 12h6M9 16h4" />
      </svg>
    </button>
  );
}

function NoteEditor({ initial, onSave, onCancel }: { initial: string; onSave: (note: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial);
  return (
    <div className="max-w-2xl">
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, TRACKER_NOTE_MAX))}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancel();
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onSave(text.trim());
        }}
        rows={3}
        placeholder="Referral, recruiter, assessment deadline…"
        aria-label="Note"
        className="w-full resize-y border border-gray-200 bg-white px-3 py-2 text-[13px] text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#121214] dark:text-zinc-100 dark:focus:border-white"
      />
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => onSave(text.trim())} className="bg-gray-900 px-3 py-1.5 text-[13px] font-semibold text-white hover:opacity-90 cursor-pointer dark:bg-white dark:text-black">
          Save note
        </button>
        <button onClick={onCancel} className="px-3 py-1.5 text-[13px] font-medium text-gray-500 hover:text-gray-900 cursor-pointer dark:text-zinc-400 dark:hover:text-zinc-100">
          Cancel
        </button>
        <span className="ml-auto text-[11px] tabular-nums text-gray-400 dark:text-zinc-500">
          {text.length}/{TRACKER_NOTE_MAX}
        </span>
      </div>
    </div>
  );
}

function Logo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center bg-gray-900 text-[11px] font-semibold text-white dark:bg-white dark:text-black">
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-6 w-6 shrink-0 border border-gray-100 bg-white object-contain dark:border-white/10" />
  );
}

function ApplyLink({ row, onOpen }: { row: Row; onOpen: () => void }) {
  if (row.closed) return <span className="text-[12px] font-medium text-gray-400 dark:text-zinc-500">Closed</span>;
  if (!row.link) return null;
  return (
    <a
      href={row.link}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className="inline-flex h-8 items-center gap-1 border border-gray-900 px-3 text-[12px] font-semibold text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:border-white dark:text-white dark:hover:bg-white dark:hover:text-black"
    >
      Apply
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17L17 7M8 7h9v9" />
      </svg>
    </a>
  );
}

function EyeOffIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A9.9 9.9 0 0112 5c6 0 9.5 7 9.5 7a17 17 0 01-2.7 3.6M6.1 6.1C3.8 7.7 2.5 12 2.5 12S6 19 12 19a9.6 9.6 0 004.2-1" />
    </svg>
  );
}

function PageButton({ children, disabled, onClick }: { children: React.ReactNode; disabled: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="h-8 border border-gray-200 px-3 text-[13px] font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
    >
      {children}
    </button>
  );
}

function Empty({ status, hasFilters, onReset }: { status: string; hasFilters: boolean; onReset: () => void }) {
  const tracked = status && status !== "none";
  return (
    <div className="border border-dashed border-gray-200 px-6 py-16 text-center dark:border-white/10">
      <p className="text-sm font-medium text-gray-900 dark:text-zinc-100">{tracked && !hasFilters ? "Nothing here yet" : "No jobs match these filters"}</p>
      <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
        {tracked && !hasFilters ? "Tick a job in All jobs, or set its status, and it shows up here." : "Try fewer filters or a different search."}
      </p>
      {hasFilters && (
        <button onClick={onReset} className="mt-4 text-sm font-medium text-gray-900 underline underline-offset-4 cursor-pointer dark:text-zinc-100">
          Clear filters
        </button>
      )}
    </div>
  );
}
