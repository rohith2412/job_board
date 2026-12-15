"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { TrackerJob } from "@/lib/data";
import type { TrackerMark } from "@/lib/tracker";
import { seasonOf, TRACKER_NOTE_MAX, TRACKER_STATUSES, type TrackerStatus } from "@/lib/tracker-status";
import { ROLE_SUGGESTIONS } from "@/lib/job-roles";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";
import { prettyLocation } from "@/lib/place-names";
import { formatSalary } from "@/lib/utils";
import { timeAgo } from "@/components/feed/time";

type Row = TrackerJob & { logo: string };

const POSTED = [
  { label: "24 hours", value: "1" },
  { label: "7 days", value: "7" },
  { label: "14 days", value: "14" },
  { label: "30 days", value: "30" },
];

// One color per stage, shown as a small dot beside its name.
const STATUS_DOT: Record<string, string> = {
  applied: "bg-sky-500",
  oa: "bg-amber-500",
  interview: "bg-violet-500",
  offer: "bg-emerald-500",
  rejected: "bg-gray-400 dark:bg-zinc-500",
};

const LAST_SEEN_KEY = "tracker:lastSeen";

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

export default function TrackerSheet({
  rows,
  total,
  page,
  pageSize,
  marks: initialMarks,
  counts: initialCounts,
  params,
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
  countries: string[];
  levels: string[];
  now: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [marks, setMarks] = useState(initialMarks);
  const [counts, setCounts] = useState(initialCounts);
  const [openNote, setOpenNote] = useState<string | null>(null);
  const [error, setError] = useState("");
  // The job whose Apply link was just opened: on coming back, we ask whether they applied.
  const [askAbout, setAskAbout] = useState<Row | null>(null);
  const opened = useRef<Row | null>(null);
  const lastSeen = useSyncExternalStore(noSubscribe, readLastSeen, () => null);

  // A fresh page of rows from the server brings its own marks and counts.
  const [shown, setShown] = useState({ initialMarks, initialCounts });
  if (shown.initialMarks !== initialMarks || shown.initialCounts !== initialCounts) {
    setShown({ initialMarks, initialCounts });
    setMarks(initialMarks);
    setCounts(initialCounts);
  }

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

  async function save(slug: string, change: { status?: TrackerStatus; note?: string }) {
    const before = marks[slug] ?? { status: "" as TrackerStatus, note: "" };
    const after = { ...before, ...change };
    setMarks((m) => ({ ...m, [slug]: after }));
    if (change.status !== undefined && change.status !== before.status) setCounts((c) => shift(c, before.status, after.status));
    setError("");
    const res = await fetch("/api/tracker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, ...change }),
    }).catch(() => null);
    if (!res?.ok) {
      setMarks((m) => ({ ...m, [slug]: before }));
      if (change.status !== undefined && change.status !== before.status) setCounts((c) => shift(c, after.status, before.status));
      setError("Couldn't save that change. Check your connection and try again.");
    }
  }

  const status = params.status ?? "";
  const sort = params.sort ?? "new";
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = ["q", "roles", "type", "location", "date", "pay"].some((k) => params[k]);

  const tabs = [
    { value: "", label: "All jobs", count: null as number | null },
    { value: "none", label: "Not applied", count: null },
    { value: "mine", label: "My applications", count: counts.mine ?? 0 },
    ...TRACKER_STATUSES.map((s) => ({ value: s.value as string, label: s.label, count: counts[s.value] ?? 0 })),
  ];

  return (
    <div className="px-4 pb-16 pt-4 sm:px-6">
      <div className="flex items-baseline justify-between gap-6">
        <h1 className="text-lg font-bold tracking-tight text-gray-900 dark:text-zinc-100">Job tracker</h1>
        <p className="text-sm tabular-nums text-gray-500 dark:text-zinc-400">
          <span className="font-semibold text-gray-900 dark:text-zinc-100">{total.toLocaleString()}</span> {total === 1 ? "job" : "jobs"}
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

      <Toolbar params={params} go={go} countries={countries} levels={levels} hasFilters={hasFilters} />

      {error && (
        <p role="alert" className="mt-3 border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </p>
      )}

      <div className={`mt-3 transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending || undefined}>
        {rows.length === 0 ? (
          <Empty status={status} hasFilters={hasFilters} onReset={() => go({ q: null, roles: null, type: null, location: null, date: null, pay: null })} />
        ) : (
          <>
            {/* Wide screens: the sheet scrolls inside its frame, header row and company column pinned. */}
            <div className="hidden max-h-[calc(100dvh-var(--header-h)-170px)] min-h-[420px] overflow-auto border border-gray-200 md:block dark:border-white/10">
              <table className="w-full min-w-[1180px] table-fixed border-separate border-spacing-0 text-[13px]">
                <thead>
                  <tr className="text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
                    <Th className="sticky left-0 z-30 w-10 text-center"><span className="sr-only">Applied</span></Th>
                    <Th className="sticky left-10 z-30 w-44">
                      <SortButton label="Company" active={sort === "company" || sort === "-company"} desc={sort === "-company"} onClick={() => go({ sort: sort === "company" ? "-company" : "company" })} />
                    </Th>
                    <Th>Role</Th>
                    <Th className="w-36">Location</Th>
                    <Th className="w-24">Level</Th>
                    <Th className="w-32">Pay</Th>
                    <Th className="w-20">
                      <SortButton label="Posted" active={sort === "new" || sort === "old"} desc={sort !== "old"} onClick={() => go({ sort: sort === "old" ? null : "old" })} />
                    </Th>
                    <Th className="w-40">Status</Th>
                    <Th className="w-12 text-center">Note</Th>
                    <Th className="w-[92px]"><span className="sr-only">Apply</span></Th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const mark = marks[row.slug] ?? { status: "" as TrackerStatus, note: "" };
                    const done = Boolean(mark.status);
                    const isNew = lastSeen !== null && row.createdAt && new Date(row.createdAt).getTime() > lastSeen;
                    const season = seasonOf(row.title);
                    return (
                      <Fragment key={row.slug}>
                        <tr className={`group ${row.closed ? "text-gray-400 dark:text-zinc-500" : "text-gray-700 dark:text-zinc-300"}`}>
                          <Td className="sticky left-0 z-10 text-center">
                            <AppliedBox checked={done} label={`Applied to ${row.title} at ${row.company}`} onChange={(v) => save(row.slug, { status: v ? "applied" : "" })} />
                          </Td>
                          <Td className="sticky left-10 z-10">
                            <span className="flex min-w-0 items-center gap-2.5">
                              <Logo src={row.logo} name={row.company} />
                              <span className="truncate font-medium text-gray-900 dark:text-zinc-100" title={row.company}>{row.company}</span>
                            </span>
                          </Td>
                          <Td>
                            <span className="flex min-w-0 items-center gap-2">
                              <Link href={`/jobs/${row.slug}`} className="truncate hover:underline hover:underline-offset-2" title={row.title}>
                                {row.title}
                              </Link>
                              {season && <span className="shrink-0 border border-gray-200 px-1.5 py-px text-[11px] text-gray-500 dark:border-white/15 dark:text-zinc-400">{season}</span>}
                              {isNew && <span className="shrink-0 bg-gray-900 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-white dark:bg-white dark:text-black">New</span>}
                            </span>
                          </Td>
                          <Td><span className="block truncate" title={row.location}>{row.location ? prettyLocation(row.location) : <Dash />}</span></Td>
                          <Td className="whitespace-nowrap">{row.experienceType}</Td>
                          <Td><span className="block truncate" title={row.salary}>{row.salary ? formatSalary(row.salary) : <Dash />}</span></Td>
                          <Td className="whitespace-nowrap tabular-nums" suppressHydrationWarning>{row.createdAt ? timeAgo(row.createdAt, now) : <Dash />}</Td>
                          <Td>
                            <StatusSelect value={mark.status} onChange={(v) => save(row.slug, { status: v })} label={`Status for ${row.title}`} />
                          </Td>
                          <Td className="text-center">
                            <NoteButton has={Boolean(mark.note)} open={openNote === row.slug} onClick={() => setOpenNote(openNote === row.slug ? null : row.slug)} />
                          </Td>
                          <Td>
                            <ApplyLink row={row} onOpen={() => { if (!done) opened.current = row; }} />
                          </Td>
                        </tr>
                        {openNote === row.slug && (
                          <tr>
                            <td colSpan={10} className="border-b border-gray-200 bg-gray-50 px-4 py-3 dark:border-white/10 dark:bg-white/[0.03]">
                              <NoteEditor
                                initial={mark.note}
                                onCancel={() => setOpenNote(null)}
                                onSave={(note) => {
                                  save(row.slug, { note });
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

            {/* Phones: one compact row per job. */}
            <ul className="divide-y divide-gray-200 border-y border-gray-200 md:hidden dark:divide-white/10 dark:border-white/10">
              {rows.map((row) => {
                const mark = marks[row.slug] ?? { status: "" as TrackerStatus, note: "" };
                const done = Boolean(mark.status);
                const isNew = lastSeen !== null && row.createdAt && new Date(row.createdAt).getTime() > lastSeen;
                return (
                  <li key={row.slug} className="py-3">
                    <div className="flex items-start gap-3">
                      <div className="pt-0.5">
                        <AppliedBox checked={done} label={`Applied to ${row.title} at ${row.company}`} onChange={(v) => save(row.slug, { status: v ? "applied" : "" })} />
                      </div>
                      <Logo src={row.logo} name={row.company} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/jobs/${row.slug}`} className={`block text-sm font-medium leading-snug ${row.closed ? "text-gray-400 dark:text-zinc-500" : "text-gray-900 dark:text-zinc-100"}`}>
                          {row.title}
                          {isNew && <span className="ml-1.5 inline-block bg-gray-900 px-1.5 py-px align-middle text-[10px] font-semibold uppercase tracking-wide text-white dark:bg-white dark:text-black">New</span>}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-zinc-400" suppressHydrationWarning>
                          {[row.company, row.location && prettyLocation(row.location), row.createdAt && timeAgo(row.createdAt, now)].filter(Boolean).join(" · ")}
                        </p>
                        {row.salary && <p className="mt-0.5 truncate text-xs font-medium text-gray-700 dark:text-zinc-300">{formatSalary(row.salary)}</p>}
                        <div className="mt-2 flex items-center gap-2">
                          <StatusSelect value={mark.status} onChange={(v) => save(row.slug, { status: v })} label={`Status for ${row.title}`} />
                          <NoteButton has={Boolean(mark.note)} open={openNote === row.slug} onClick={() => setOpenNote(openNote === row.slug ? null : row.slug)} />
                          <div className="ml-auto">
                            <ApplyLink row={row} onOpen={() => { if (!done) opened.current = row; }} />
                          </div>
                        </div>
                        {openNote === row.slug && (
                          <div className="mt-2">
                            <NoteEditor
                              initial={mark.note}
                              onCancel={() => setOpenNote(null)}
                              onSave={(note) => {
                                save(row.slug, { note });
                                setOpenNote(null);
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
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
            <PageButton disabled={page <= 1} onClick={() => go({ page: page > 2 ? String(page - 1) : null })}>Previous</PageButton>
            <span className="tabular-nums">
              Page {page} of {pages.toLocaleString()}
            </span>
            <PageButton disabled={page >= pages} onClick={() => go({ page: String(page + 1) })}>Next</PageButton>
          </div>
        </div>
      )}

      {askAbout && (
        <div role="dialog" aria-label="Did you apply?" className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md border border-gray-200 bg-white p-4 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.3)] dark:border-white/10 dark:bg-[#111214]">
          <p className="text-sm text-gray-900 dark:text-zinc-100">
            Did you apply to <span className="font-semibold">{askAbout.title}</span> at {askAbout.company}?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                save(askAbout.slug, { status: "applied" });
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

function shift(counts: Record<string, number>, from: string, to: string) {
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

function Toolbar({
  params,
  go,
  countries,
  levels,
  hasFilters,
}: {
  params: Record<string, string>;
  go: (changes: Record<string, string | null>) => void;
  countries: string[];
  levels: string[];
  hasFilters: boolean;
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

  const roleLabel = (q: string) => ROLE_SUGGESTIONS.find((r) => r.q === q)?.label ?? q;
  const datePicked = POSTED.find((p) => p.value === params.date);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <label className="relative w-full sm:w-64">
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
          className="h-9 w-full border border-gray-200 bg-white pl-9 pr-3 text-[13px] text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-zinc-100 dark:focus:border-white"
        />
      </label>
      <FilterMenu
        label="Role"
        picked={splitMulti(params.roles).map(roleLabel)}
        options={ROLE_SUGGESTIONS.map((r) => ({ label: r.label, on: splitMulti(params.roles).includes(r.q), pick: () => go({ roles: toggleMulti(params.roles ?? null, r.q) }) }))}
        onClear={() => go({ roles: null })}
      />
      <FilterMenu
        label="Level"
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
      <button
        onClick={() => go({ pay: params.pay === "1" ? null : "1" })}
        aria-pressed={params.pay === "1"}
        className={`h-9 border px-3 text-[13px] font-medium transition-colors cursor-pointer ${
          params.pay === "1"
            ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black"
            : "border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 dark:border-white/15 dark:text-zinc-400 dark:hover:border-white/30 dark:hover:text-zinc-100"
        }`}
      >
        Salary listed
      </button>
      {hasFilters && (
        <button
          onClick={() => {
            setQuery("");
            sent.current = "";
            go({ q: null, roles: null, type: null, location: null, date: null, pay: null });
          }}
          className="h-9 px-2 text-[13px] font-medium text-gray-500 underline-offset-4 hover:text-gray-900 hover:underline cursor-pointer dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Clear filters
        </button>
      )}
    </div>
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
  }, [open]);

  const active = picked.length > 0;
  const summary = !active ? label : picked.length === 1 ? `${label}: ${picked[0]}` : `${label}: ${picked.length}`;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="true"
        className={`flex h-9 max-w-[220px] items-center gap-1.5 border px-3 text-[13px] font-medium transition-colors cursor-pointer ${
          active
            ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black"
            : "border-gray-200 text-gray-600 hover:border-gray-400 hover:text-gray-900 dark:border-white/15 dark:text-zinc-400 dark:hover:border-white/30 dark:hover:text-zinc-100"
        }`}
      >
        <span className="truncate">{summary}</span>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-72 w-56 overflow-y-auto border border-gray-200 bg-white py-1 shadow-lg shadow-black/5 dark:border-white/15 dark:bg-[#111214]">
          {options.map((o) => (
            <button
              key={o.label}
              onClick={() => {
                o.pick();
                if (single) setOpen(false);
              }}
              aria-pressed={o.on}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-gray-700 transition-colors hover:bg-gray-50 cursor-pointer dark:text-zinc-300 dark:hover:bg-white/5"
            >
              <span
                aria-hidden="true"
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${single ? "rounded-full" : ""} ${
                  o.on ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black" : "border-gray-300 dark:border-white/25"
                }`}
              >
                {o.on && (
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                )}
              </span>
              <span className="truncate">{o.label}</span>
            </button>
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
      )}
    </div>
  );
}

function Th({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={`sticky top-0 z-20 border-b border-gray-200 bg-gray-50 px-3 py-2.5 font-semibold dark:border-white/10 dark:bg-[#141417] ${className}`}>
      {children}
    </th>
  );
}

function Td({ children, className = "", suppressHydrationWarning }: { children?: React.ReactNode; className?: string; suppressHydrationWarning?: boolean }) {
  return (
    <td
      suppressHydrationWarning={suppressHydrationWarning}
      className={`max-w-0 border-b border-gray-100 bg-white px-3 py-1.5 group-hover:bg-gray-50 dark:border-white/[0.06] dark:bg-[#09090b] dark:group-hover:bg-[#111214] ${className}`}
    >
      {children}
    </td>
  );
}

function Dash() {
  return <span className="text-gray-300 dark:text-zinc-600">—</span>;
}

function SortButton({ label, active, desc, onClick }: { label: string; active: boolean; desc: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-1 uppercase tracking-wider cursor-pointer ${active ? "text-gray-900 dark:text-zinc-100" : "hover:text-gray-900 dark:hover:text-zinc-100"}`}>
      {label}
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={active ? "" : "opacity-30"}>
        {desc ? <path d="M12 5v14M6 13l6 6 6-6" /> : <path d="M12 19V5M6 11l6-6 6 6" />}
      </svg>
    </button>
  );
}

function AppliedBox({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className="h-4 w-4 cursor-pointer accent-gray-900 align-middle dark:accent-white"
    />
  );
}

function StatusSelect({ value, onChange, label }: { value: TrackerStatus; onChange: (v: TrackerStatus) => void; label: string }) {
  return (
    <span className="relative inline-flex items-center">
      <span aria-hidden="true" className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full ${STATUS_DOT[value] ?? "border border-gray-300 dark:border-zinc-600"}`} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TrackerStatus)}
        aria-label={label}
        className={`h-8 w-[136px] cursor-pointer appearance-none border bg-transparent pl-6 pr-6 text-[13px] focus:outline-none ${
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
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-2 text-gray-400">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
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
        className="w-full resize-y border border-gray-200 bg-white px-3 py-2 text-[13px] text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#09090b] dark:text-zinc-100 dark:focus:border-white"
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
      <p className="text-sm font-medium text-gray-900 dark:text-zinc-100">
        {tracked && !hasFilters ? "Nothing here yet" : "No jobs match these filters"}
      </p>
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
