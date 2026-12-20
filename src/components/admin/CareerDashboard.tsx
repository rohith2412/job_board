"use client";

import { useCallback, useEffect, useState } from "react";
import type { EngineStats } from "@/lib/career-pages/stats";
import type { JobRunRecord } from "@/lib/career-pages/runs";

const card = "rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4";
const button =
  "rounded-lg border border-gray-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-zinc-200 hover:bg-gray-50 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-50 disabled:cursor-default";

const OUTCOME: Record<string, string> = {
  ok: "Read",
  not_modified: "Unchanged",
  blocked: "Blocked",
  rate_limited: "Rate limited",
  robots_disallowed: "robots.txt",
  robots_unavailable: "robots.txt down",
  not_found: "Not found",
  client_error: "Refused",
  server_error: "Site error",
  timeout: "Timed out",
  network_error: "No connection",
  unsafe_target: "Unsafe",
  too_large: "Too large",
  not_html: "Not a page",
  too_many_redirects: "Redirect loop",
  parse_error: "Unreadable",
  unsupported: "No job list",
};

const n = (v: number) => v.toLocaleString("en-US");
const plural = (v: number, one: string, many = `${one}s`) => `${n(v)} ${v === 1 ? one : many}`;

function ago(iso: string, now: number): string {
  const mins = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// One run in the record: what it did, opening to the jobs it posted and anything that went wrong.
function RunRow({ run }: { run: JobRunRecord }) {
  const parts = [
    `${plural(run.postedCount, "job")} posted`,
    run.closedJobs ? `${n(run.closedJobs)} closed` : "",
    `${plural(run.checked, "company", "companies")} checked`,
    run.companiesAdded ? `${n(run.companiesAdded)} new compan${run.companiesAdded === 1 ? "y" : "ies"}` : "",
    run.logosAdded ? plural(run.logosAdded, "logo") : "",
  ].filter(Boolean);
  return (
    <li className="border-t border-gray-100 dark:border-zinc-800 first:border-t-0">
      <details className="group py-2">
        <summary className="flex cursor-pointer select-none flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
          <span className="font-medium text-gray-900 dark:text-zinc-100 tabular-nums">{when(run.startedAt)}</span>
          <span className="rounded-full bg-gray-100 dark:bg-zinc-800 px-1.5 text-[10px] text-gray-600 dark:text-zinc-300">
            {run.source === "mac" ? "Mac" : "Run now"}
          </span>
          <span className="text-gray-600 dark:text-zinc-300">{parts.join(" · ")}</span>
          <span className="text-gray-400 dark:text-zinc-500 tabular-nums">{Math.max(1, Math.round(run.durationMs / 1000))} s</span>
          {run.problems.length > 0 && (
            <span className="text-amber-700 dark:text-amber-400">{plural(run.problems.length, "problem")}</span>
          )}
        </summary>
        {run.posted.length > 0 && (
          <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto pl-2 text-[11px]" aria-label="Jobs posted in this run">
            {run.posted.map((j) => (
              <li key={j.slug} className="truncate">
                <a href={`/jobs/${j.slug}`} target="_blank" rel="noreferrer" className="text-gray-900 dark:text-zinc-100 hover:underline">
                  {j.title}
                </a>
                <span className="text-gray-500 dark:text-zinc-400"> · {j.company}</span>
              </li>
            ))}
            {run.postedCount > run.posted.length && (
              <li className="text-gray-500 dark:text-zinc-400">and {n(run.postedCount - run.posted.length)} more</li>
            )}
          </ul>
        )}
        {run.problems.length > 0 && (
          <ul className="mt-2 space-y-0.5 pl-2 text-[11px] text-amber-800 dark:text-amber-300" aria-label="Problems in this run">
            {run.problems.map((p, i) => (
              <li key={i} className="break-words">{p}</li>
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl bg-gray-50 dark:bg-zinc-800/60 px-3 py-2.5">
      <p className="text-[11px] text-gray-500 dark:text-zinc-400">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-gray-900 dark:text-zinc-100">{value}</p>
      {note && <p className="text-[11px] text-gray-500 dark:text-zinc-400">{note}</p>}
    </div>
  );
}

// The engine at a glance: what was checked and published in the last day, the monthly pace, and the
// companies that need a look.
export default function CareerDashboard({ refresh, onRan }: { refresh: number; onRan: (message: string) => void }) {
  const [stats, setStats] = useState<EngineStats | null>(null);
  const [runs, setRuns] = useState<JobRunRecord[] | null>(null);
  const [allRuns, setAllRuns] = useState(false);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const [res, runsRes] = await Promise.all([
      fetch("/api/admin/career-pages/stats", { cache: "no-store" }),
      fetch("/api/admin/career-pages/runs", { cache: "no-store" }),
    ]);
    if (res.ok) setStats(await res.json());
    if (runsRes.ok) setRuns(((await runsRes.json()) as { runs: JobRunRecord[] }).runs);
    setNow(Date.now());
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load, refresh]);

  async function toggle(what: "publishing" | "discovery") {
    if (!stats) return;
    setBusy(what);
    const res = await fetch("/api/admin/career-pages/stats", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [what]: !stats[what].enabled }) });
    setBusy("");
    if (res.ok) setStats(await res.json());
  }

  async function runNow() {
    setBusy("run");
    const res = await fetch("/api/admin/career-pages/run", { method: "POST" });
    setBusy("");
    const r = await res.json().catch(() => ({}));
    onRan(
      res.ok
        ? `Checked ${r.checked} companies: ${r.newJobs} new jobs, ${r.published} published, ${r.closedJobs} closed${r.stillDue ? `; ${r.stillDue} still due (the Mac's hourly run continues)` : ""}.`
        : r.error ?? "Couldn't run the checks."
    );
    load();
  }

  if (!stats) return <div className={`${card} h-40 animate-pulse`} aria-label="Loading engine stats" />;
  const { companies, last24h, jobs, publishing, discovery, attention } = stats;
  const successRate = last24h.checks ? Math.round((last24h.succeeded / last24h.checks) * 100) : 0;
  const outcomes = Object.entries(last24h.outcomes).sort((a, b) => b[1] - a[1]);

  const on = publishing.enabled && discovery.enabled;
  // The job search runs on the Mac, hourly while it's awake; a long gap means the Mac has been asleep or off.
  const lastMac = runs?.find((r) => r.source === "mac");
  const stale = !lastMac || now - new Date(lastMac.startedAt).getTime() > 3 * 3_600_000;
  const shownRuns = runs ? (allRuns ? runs : runs.slice(0, 8)) : [];

  return (
    <section className={card} aria-labelledby="engine-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="engine-heading" className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-zinc-100">
            <span className={`h-2 w-2 rounded-full ${on && !stale ? "bg-green-500" : "bg-amber-500"}`} aria-hidden />
            Jobs autopilot {on ? "is on" : "is partly off"}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
            Runs on your Mac every hour while it&apos;s awake: finds companies, publishes their new US/Canada jobs and removes
            closed ones.{" "}
            {lastMac ? `Last run ${ago(lastMac.startedAt, now)}, ${plural(lastMac.postedCount, "job")} posted.` : "No run recorded yet."}
          </p>
          {runs && stale && (
            <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              {lastMac ? `The Mac hasn't run the jobs since ${when(lastMac.startedAt)}.` : "The Mac hasn't run the jobs yet."} Open it
              (awake, not asleep) and it catches up by itself.
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label="Jobs published today" value={n(last24h.published)} note="last 24 hours" />
        <Tile label="Jobs published this month" value={n(jobs.published30d)} note={`on pace for ${n(jobs.monthlyPace)} a month`} />
        <Tile label="Companies watched" value={n(companies.active)} note={`${n(discovery.added24h)} added today`} />
        <Tile label="Open US/Canada jobs" value={n(jobs.open)} note="at those companies" />
      </div>

      <div className="mt-3 border-t border-gray-100 dark:border-zinc-800 pt-3">
        <h3 className="text-xs font-semibold text-gray-700 dark:text-zinc-200">Recent runs</h3>
        {runs === null ? (
          <div className="mt-2 h-16 animate-pulse rounded-lg bg-gray-50 dark:bg-zinc-800/60" aria-label="Loading runs" />
        ) : runs.length === 0 ? (
          <p className="mt-1 text-[11px] text-gray-500 dark:text-zinc-400">None yet. Each run is listed here with the jobs it posted.</p>
        ) : (
          <>
            <ul className="mt-1">
              {shownRuns.map((r) => (
                <RunRow key={r.id} run={r} />
              ))}
            </ul>
            {runs.length > shownRuns.length && (
              <button className={`${button} mt-1`} onClick={() => setAllRuns(true)}>
                Show all {runs.length}
              </button>
            )}
          </>
        )}
      </div>

      <details className="mt-3 border-t border-gray-100 dark:border-zinc-800 pt-3 text-[11px] text-gray-600 dark:text-zinc-300">
        <summary className="cursor-pointer select-none text-xs font-semibold text-gray-700 dark:text-zinc-200">
          Details and switches{attention.length ? ` · ${attention.length} compan${attention.length === 1 ? "y needs" : "ies need"} a look` : ""}
        </summary>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Tile label="New jobs seen in 24 h" value={n(last24h.newJobs)} note={`${n(last24h.closedJobs)} closed · ${n(last24h.duplicates)} duplicates skipped`} />
          <Tile label="Checks in 24 h" value={n(last24h.checks)} note={last24h.checks ? `${successRate}% read · avg ${(last24h.avgMs / 1000).toFixed(1)} s` : "None yet"} />
          <Tile label="Waiting to publish" value={n(jobs.queued)} note={publishing.perDay === null ? "no daily limit" : `${n(publishing.leftToday ?? 0)} of ${n(publishing.perDay)} left today`} />
          <Tile label="Boards to look at" value={n(discovery.waiting)} note={`${n(discovery.companiesFound)} companies found so far`} />
        </div>

        {outcomes.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Check results in the last 24 hours">
            {outcomes.map(([o, count]) => (
              <li key={o} className="rounded-full bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 text-gray-700 dark:text-zinc-300">
                {OUTCOME[o] ?? o} · {n(count)}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button className={button} disabled={busy === "publishing"} onClick={() => toggle("publishing")}>
            {publishing.enabled ? "Pause publishing" : "Resume publishing"}
          </button>
          <button className={button} disabled={busy === "discovery"} onClick={() => toggle("discovery")}>
            {discovery.enabled ? "Stop adding companies" : "Resume adding companies"}
          </button>
          <button className={button} disabled={busy === "run" || !companies.due} onClick={runNow} title="Optional: the Mac's hourly run does this anyway.">
            {busy === "run" ? "Checking…" : `Run now (${n(companies.due)} due)`}
          </button>
        </div>

        {attention.length > 0 && (
          <div className="mt-3">
            <h3 className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Needs a look</h3>
            <ul className="mt-1.5 space-y-1.5">
              {attention.map((c) => (
                <li key={c.id} className="flex flex-wrap gap-x-2">
                  <span className="font-medium text-gray-900 dark:text-zinc-100">{c.name}</span>
                  <span className="text-red-700 dark:text-red-400">
                    {c.status === "failed" ? "Failed" : `${c.failures} failure${c.failures === 1 ? "" : "s"} in a row`} · {OUTCOME[c.outcome ?? ""] ?? c.outcome ?? "—"}
                  </span>
                  {c.error && <span className="basis-full text-gray-500 dark:text-zinc-400">{c.error}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </details>
    </section>
  );
}
