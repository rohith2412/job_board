"use client";

import { useCallback, useEffect, useState } from "react";
import type { EngineStats } from "@/lib/career-pages/stats";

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

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl bg-gray-50 dark:bg-zinc-800/60 px-3 py-2.5">
      <p className="text-[11px] text-gray-500 dark:text-zinc-400">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums text-gray-900 dark:text-zinc-100">{value}</p>
      {note && <p className="text-[11px] text-gray-500 dark:text-zinc-400">{note}</p>}
    </div>
  );
}

// The engine at a glance: what was checked and published in the last day, progress to the monthly goal, and the
// companies that need a look.
export default function CareerDashboard({ refresh, onRan }: { refresh: number; onRan: (message: string) => void }) {
  const [stats, setStats] = useState<EngineStats | null>(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/career-pages/stats", { cache: "no-store" });
    if (res.ok) setStats(await res.json());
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
        ? `Checked ${r.checked} companies: ${r.newJobs} new jobs, ${r.published} published, ${r.closedJobs} closed${r.stillDue ? `; ${r.stillDue} still due (the hourly run continues)` : ""}.`
        : r.error ?? "Couldn't run the checks."
    );
    load();
  }

  if (!stats) return <div className={`${card} h-40 animate-pulse`} aria-label="Loading engine stats" />;
  const { companies, last24h, jobs, publishing, discovery, attention } = stats;
  const successRate = last24h.checks ? Math.round((last24h.succeeded / last24h.checks) * 100) : 0;
  const goalShare = Math.min(100, Math.round((jobs.monthlyPace / jobs.goal) * 100));
  const outcomes = Object.entries(last24h.outcomes).sort((a, b) => b[1] - a[1]);

  return (
    <section className={card} aria-labelledby="engine-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="engine-heading" className="text-base font-semibold text-gray-900 dark:text-zinc-100">
            Monitoring
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
            Runs by itself every hour: checks companies, publishes new jobs, closes gone ones and adds new companies. Publishing is{" "}
            <span className={publishing.enabled ? "font-semibold text-green-700 dark:text-green-400" : "font-semibold text-red-700 dark:text-red-400"}>
              {publishing.enabled ? "on" : "off"}
            </span>
            {publishing.enabled ? ` · ${n(publishing.leftToday)} of ${n(publishing.perDay)} left today` : " · new jobs wait in the queue"}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button className={button} disabled={busy === "run" || !companies.due} onClick={runNow} title={companies.due ? "" : "No company is due"}>
            {busy === "run" ? "Checking…" : `Run due checks (${n(companies.due)})`}
          </button>
          <button className={button} disabled={busy === "publishing"} onClick={() => toggle("publishing")}>
            {publishing.enabled ? "Pause publishing" : "Resume publishing"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gray-50 dark:bg-zinc-800/60 px-3 py-2.5 text-[11px] text-gray-600 dark:text-zinc-300">
        <p>
          <span className="font-semibold text-gray-900 dark:text-zinc-100">Finding companies automatically: </span>
          {discovery.enabled ? (
            companies.active >= discovery.target ? (
              `paused at the target of ${n(discovery.target)} active companies`
            ) : (
              <>
                {n(discovery.companiesFound)} added so far ({n(discovery.added24h)} in 24 h) · {n(discovery.waiting)} boards waiting to be checked · adds companies with 3+ US/Canada jobs until {n(discovery.target)} are monitored
              </>
            )
          ) : (
            "off"
          )}
        </p>
        <button className={button} disabled={busy === "discovery"} onClick={() => toggle("discovery")}>
          {discovery.enabled ? "Stop finding companies" : "Find companies automatically"}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Tile label="Published in 30 days" value={n(jobs.published30d)} note={`Pace ${n(jobs.monthlyPace)}/month · goal ${n(jobs.goal)}`} />
        <Tile label="Published in 24 h" value={n(last24h.published)} note={`${n(jobs.queued)} queued`} />
        <Tile label="New jobs in 24 h" value={n(last24h.newJobs)} note={`${n(last24h.closedJobs)} closed · ${n(last24h.duplicates)} duplicates skipped`} />
        <Tile label="Checks in 24 h" value={n(last24h.checks)} note={last24h.checks ? `${successRate}% read · avg ${(last24h.avgMs / 1000).toFixed(1)} s` : "None yet"} />
        <Tile label="Companies" value={n(companies.total)} note={`${n(companies.active)} active · ${n(companies.paused)} paused`} />
        <Tile label="Failing" value={n(companies.failed)} note={`${n(companies.unsupported)} without a readable job list`} />
        <Tile label="Open jobs tracked" value={n(jobs.open)} note="US and Canada" />
        <Tile label="Jobs seen in 24 h" value={n(last24h.jobsFound)} note="All places" />
      </div>

      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-gray-500 dark:text-zinc-400">
          <span>Monthly pace toward {n(jobs.goal)} jobs</span>
          <span className="tabular-nums">{goalShare}%</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-zinc-800" role="progressbar" aria-valuenow={goalShare} aria-valuemin={0} aria-valuemax={100} aria-label="Monthly pace toward the goal">
          <div className="h-full rounded-full bg-gray-900 dark:bg-zinc-100" style={{ width: `${goalShare}%` }} />
        </div>
      </div>

      {outcomes.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5 text-[11px]" aria-label="Check results in the last 24 hours">
          {outcomes.map(([o, count]) => (
            <li key={o} className="rounded-full bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 text-gray-700 dark:text-zinc-300">
              {OUTCOME[o] ?? o} · {n(count)}
            </li>
          ))}
        </ul>
      )}

      {attention.length > 0 && (
        <div className="mt-3 border-t border-gray-100 dark:border-zinc-800 pt-3">
          <h3 className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Needs a look</h3>
          <ul className="mt-1.5 space-y-1.5 text-[11px]">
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
    </section>
  );
}
