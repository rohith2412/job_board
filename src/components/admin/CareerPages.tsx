"use client";

import { useCallback, useEffect, useState } from "react";
import CareerDashboard from "./CareerDashboard";

type Company = {
  id: string;
  name: string;
  website: string;
  careerPageUrl: string;
  careerPageType: string;
  atsToken: string;
  priority: "high" | "medium" | "standard";
  frequencyHours: number;
  status: "active" | "paused" | "failed";
  consecutiveFailures: number;
  lastCheckedAt: string | null;
  lastSuccessfulCheckAt: string | null;
  nextCheckAt: string | null;
  source: string;
  lastOutcome: string | null;
  lastStatusCode: number | null;
  lastError: string;
  lastJobCount: number;
  lastRegionJobCount: number;
};

type Log = {
  id: string;
  at: string;
  outcome: string;
  statusCode: number | null;
  durationMs: number;
  bytes: number;
  changed: boolean;
  attempts: number;
  error: string;
  trigger: string;
  method: string;
  jobsFound: number;
  jobsInRegion: number;
  newJobs: number;
  closedJobs: number;
  published: number;
};

type CheckResult = {
  outcome: string;
  statusCode?: number;
  durationMs: number;
  bytes: number;
  changed: boolean;
  requests: number;
  error: string;
  method: string | null;
  source: string;
  jobsFound: number;
  jobsInRegion: number;
  newJobs?: number;
  closedJobs?: number;
  published?: number;
  sample: { title: string; location: string; url: string }[];
};

type ListData = {
  companies: Company[];
  matching: number;
  page: number;
  pageSize: number;
  counts: { total: number; active: number; paused: number; failed: number };
  types: { type: string; count: number }[];
};

type ImportResult = {
  total: number;
  added: number;
  accepted: { row: number; name: string; careerPageUrl: string; careerPageType: string; priority: string }[];
  skipped: { row: number; name: string; reason: string }[];
  dryRun: boolean;
  error?: string;
};

type Draft = { name: string; careerPageUrl: string; website: string; priority: Company["priority"] };
const EMPTY: Draft = { name: "", careerPageUrl: "", website: "", priority: "standard" };

const TYPE_LABEL: Record<string, string> = {
  unknown: "Not detected yet",
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  smartrecruiters: "SmartRecruiters",
  workday: "Workday",
  workable: "Workable",
  recruitee: "Recruitee",
  teamtailor: "Teamtailor",
  personio: "Personio",
  bamboohr: "BambooHR",
  jobvite: "Jobvite",
  jsonld: "Structured data",
  html: "Page HTML",
  unsupported: "Unsupported",
};

const PRIORITY_LABEL: Record<Company["priority"], string> = { high: "Every 2 hours", medium: "Every 4 hours", standard: "Every 6 hours" };

const OUTCOME_LABEL: Record<string, string> = {
  ok: "Fetched",
  not_modified: "Unchanged",
  blocked: "Blocked",
  rate_limited: "Rate limited",
  robots_disallowed: "Not allowed by robots.txt",
  robots_unavailable: "robots.txt unavailable",
  not_found: "Page not found",
  client_error: "Request refused",
  server_error: "Site error",
  timeout: "Timed out",
  network_error: "Couldn't connect",
  unsafe_target: "Unsafe address",
  too_large: "Page too large",
  not_html: "Not a web page",
  too_many_redirects: "Too many redirects",
  parse_error: "Couldn't read the job list",
  unsupported: "No job list found",
};
const good = (o: string | null) => o === "ok" || o === "not_modified";

function size(bytes: number) {
  return bytes >= 1_000_000 ? `${(bytes / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1000))} KB`;
}

const METHOD_LABEL: Record<string, string> = { ats_api: "job board feed", jsonld: "page data" };

type Described = {
  outcome: string;
  statusCode?: number | null;
  durationMs: number;
  bytes: number;
  changed: boolean;
  method?: string | null;
  jobsFound?: number;
  jobsInRegion?: number;
  newJobs?: number;
  closedJobs?: number;
  published?: number;
};

function describe(r: Described) {
  const parts = [OUTCOME_LABEL[r.outcome] ?? r.outcome];
  if (r.statusCode && r.outcome !== "ok") parts.push(String(r.statusCode));
  if (r.outcome === "ok") {
    parts.push(`${r.jobsFound ?? 0} jobs, ${r.jobsInRegion ?? 0} in US/Canada`);
    if (r.method) parts.push(`from the ${METHOD_LABEL[r.method] ?? r.method}`);
    if (r.newJobs) parts.push(`${r.newJobs} new`);
    if (r.closedJobs) parts.push(`${r.closedJobs} closed`);
    if (r.published) parts.push(`${r.published} published`);
    if (!r.newJobs && !r.closedJobs) parts.push(r.changed ? "changed" : "no change");
  }
  if (r.bytes) parts.push(size(r.bytes));
  parts.push(`${(r.durationMs / 1000).toFixed(1)} s`);
  return parts.join(" · ");
}

const input =
  "w-full rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 px-3 py-2 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-600";
const button =
  "rounded-lg border border-gray-200 dark:border-zinc-800 px-3 py-2 text-xs font-semibold text-gray-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer disabled:opacity-50 disabled:cursor-default";
const primary = "rounded-lg bg-gray-900 dark:bg-white px-3 py-2 text-xs font-semibold text-white dark:text-black hover:bg-black dark:hover:bg-zinc-200 cursor-pointer disabled:opacity-50 disabled:cursor-default";
const card = "rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4";

function when(iso: string | null) {
  if (!iso) return "Not checked yet";
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 60) return `Checked ${Math.max(mins, 0)} min ago`;
  if (mins < 48 * 60) return `Checked ${Math.floor(mins / 60)} h ago`;
  return `Checked ${Math.floor(mins / 1440)} days ago`;
}

function CompanyFields({ draft, onChange }: { draft: Draft; onChange: (d: Draft) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <input className={input} placeholder="Company name" value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} aria-label="Company name" />
      <input className={input} placeholder="Career page, e.g. https://stripe.com/jobs" value={draft.careerPageUrl} onChange={(e) => onChange({ ...draft, careerPageUrl: e.target.value })} aria-label="Career page address" />
      <input className={input} placeholder="Website (optional)" value={draft.website} onChange={(e) => onChange({ ...draft, website: e.target.value })} aria-label="Company website" />
      <select className={input} value={draft.priority} onChange={(e) => onChange({ ...draft, priority: e.target.value as Draft["priority"] })} aria-label="How often to check">
        <option value="standard">Check every 6 hours</option>
        <option value="medium">Check every 4 hours</option>
        <option value="high">Check every 2 hours</option>
      </select>
    </div>
  );
}

// The registry of companies whose official career pages are checked for new roles.
export default function CareerPages() {
  const [data, setData] = useState<ListData | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(EMPTY);
  const [csv, setCsv] = useState<{ name: string; text: string } | null>(null);
  const [preview, setPreview] = useState<ImportResult | null>(null);
  const [logsFor, setLogsFor] = useState<string | null>(null);
  const [logs, setLogs] = useState<Log[] | null>(null);
  const [statsKey, setStatsKey] = useState(0);
  // Companies are found and added automatically; the list is only for fixing one by hand.
  const [managing, setManaging] = useState(false);

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ q: query, status, page: String(page) });
    const res = await fetch(`/api/admin/career-pages?${qs}`, { cache: "no-store" });
    if (res.ok) setData(await res.json());
    else setMessage("Couldn't load companies. Try refreshing.");
  }, [query, status, page]);

  useEffect(() => {
    const t = setTimeout(load, query ? 250 : 0);
    return () => clearTimeout(t);
  }, [load, query]);

  async function send(url: string, method: string, body?: unknown) {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, json };
  }

  async function add() {
    setBusy("add");
    const { ok, json } = await send("/api/admin/career-pages", "POST", draft);
    setBusy("");
    if (!ok) return setMessage(json.error ?? "Couldn't add that company.");
    setMessage(`Added ${json.company.name}.`);
    setDraft(EMPTY);
    setAdding(false);
    load();
    setStatsKey((k) => k + 1);
  }

  async function save(id: string) {
    setBusy(`edit:${id}`);
    const { ok, json } = await send(`/api/admin/career-pages/${id}`, "PATCH", editDraft);
    setBusy("");
    if (!ok) return setMessage(json.error ?? "Couldn't save that.");
    setEditing(null);
    setMessage(`Saved ${json.company.name}.`);
    load();
    setStatsKey((k) => k + 1);
  }

  async function setCompanyStatus(c: Company, next: "active" | "paused") {
    setBusy(`status:${c.id}`);
    const { ok, json } = await send(`/api/admin/career-pages/${c.id}`, "PATCH", { status: next });
    setBusy("");
    if (!ok) return setMessage(json.error ?? "Couldn't change that.");
    setMessage(next === "paused" ? `Paused ${c.name}.` : `${c.name} will be checked at the next run.`);
    load();
    setStatsKey((k) => k + 1);
  }

  async function remove(c: Company) {
    if (!window.confirm(`Stop monitoring ${c.name} and remove it from the list?`)) return;
    setBusy(`remove:${c.id}`);
    const { ok, json } = await send(`/api/admin/career-pages/${c.id}`, "DELETE");
    setBusy("");
    if (!ok) return setMessage(json.error ?? "Couldn't remove that.");
    setMessage(`Removed ${c.name}.`);
    load();
    setStatsKey((k) => k + 1);
  }

  async function loadLogs(id: string) {
    setLogs(null);
    const res = await fetch(`/api/admin/career-pages/${id}/logs`, { cache: "no-store" });
    setLogs(res.ok ? (await res.json()).logs : []);
  }

  async function check(c: Company) {
    setBusy(`check:${c.id}`);
    const { ok, json } = await send(`/api/admin/career-pages/${c.id}/check`, "POST");
    setBusy("");
    if (!ok) return setMessage(json.error ?? "Couldn't check that page.");
    const r = json.result as CheckResult;
    const sample = r.sample.length ? ` E.g. ${r.sample.slice(0, 3).map((j) => `${j.title} (${j.location})`).join("; ")}.` : "";
    setMessage(`${c.name}: ${describe(r)}${r.error ? `. ${r.error}` : ""}.${sample}`);
    if (logsFor === c.id) loadLogs(c.id);
    load();
    setStatsKey((k) => k + 1);
  }

  function toggleLogs(id: string) {
    if (logsFor === id) {
      setLogsFor(null);
      return;
    }
    setLogsFor(id);
    loadLogs(id);
  }

  async function runImport(dryRun: boolean) {
    if (!csv) return;
    setBusy(dryRun ? "preview" : "import");
    const { json } = await send("/api/admin/career-pages/import", "POST", { csv: csv.text, dryRun });
    setBusy("");
    if (json.error) {
      setPreview(null);
      return setMessage(json.error);
    }
    if (dryRun) return setPreview(json);
    setPreview(null);
    setCsv(null);
    setMessage(`Imported ${json.added} ${json.added === 1 ? "company" : "companies"}${json.skipped.length ? `; skipped ${json.skipped.length}` : ""}.`);
    setPage(0);
    load();
    setStatsKey((k) => k + 1);
  }

  async function useFeedCompanies() {
    setPreview(null);
    const res = await fetch("/api/admin/career-pages/feed-companies", { cache: "no-store" });
    if (!res.ok) return setMessage("Couldn't load the daily-feed companies.");
    setCsv({ name: "daily-feed companies", text: (await res.json()).csv });
  }

  async function pickFile(file: File | undefined) {
    setPreview(null);
    if (!file) return setCsv(null);
    if (file.size > 2_000_000) return setMessage("That file is larger than 2 MB.");
    setCsv({ name: file.name, text: await file.text() });
  }

  const counts = data?.counts;
  const pages = data ? Math.max(1, Math.ceil(data.matching / data.pageSize)) : 1;

  return (
    <div className="flex flex-col gap-3 px-4 py-4 pb-24 sm:px-6">
      <CareerDashboard
        refresh={statsKey}
        onRan={(m) => {
          setMessage(m);
          load();
        }}
      />
      <button className={`${button} self-start`} onClick={() => setManaging((v) => !v)} aria-expanded={managing}>
        {managing ? "Hide companies" : `Manage companies by hand${counts ? ` (${counts.total.toLocaleString("en-US")})` : ""}`}
      </button>
      {!managing && message && <p className="text-xs text-gray-600 dark:text-zinc-300" role="status">{message}</p>}
      {managing && (
      <>
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 dark:text-zinc-100">Career pages</h2>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
              Companies whose official career pages are checked for new roles. “Check now” reads a company’s open jobs and logs how it went.
            </p>
          </div>
          <button className={button} onClick={() => setAdding((v) => !v)}>
            {adding ? "Cancel" : "Add company"}
          </button>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {(
            [
              ["total", "monitored", "bg-gray-50 dark:bg-white/[0.03] text-gray-900 dark:text-zinc-100"],
              ["active", "active", "bg-green-50 dark:bg-green-500/10 text-green-800 dark:text-green-300"],
              ["paused", "paused", "bg-gray-50 dark:bg-white/[0.03] text-gray-900 dark:text-zinc-100"],
              ["failed", "failing", "bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300"],
            ] as const
          ).map(([key, label, tone]) => (
            <div key={key} className={`rounded-xl py-2 ${tone}`}>
              <p className="text-lg font-bold tabular-nums">{counts ? counts[key].toLocaleString("en-US") : "–"}</p>
              <p className="text-[11px] opacity-75">{label}</p>
            </div>
          ))}
        </div>
        {data && data.types.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {data.types.map((t) => (
              <span key={t.type} className="rounded-full bg-gray-100 dark:bg-white/10 px-2.5 py-1 text-[11px] font-medium text-gray-600 dark:text-zinc-300">
                {TYPE_LABEL[t.type] ?? t.type} · {t.count}
              </span>
            ))}
          </div>
        )}
        {adding && (
          <div className="mt-4 border-t border-gray-100 dark:border-zinc-800 pt-4">
            <CompanyFields draft={draft} onChange={setDraft} />
            <div className="mt-2 flex justify-end">
              <button className={primary} disabled={busy === "add" || !draft.name.trim() || !draft.careerPageUrl.trim()} onClick={add}>
                {busy === "add" ? "Adding…" : "Add company"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={card}>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Import a CSV</h3>
        <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500 dark:text-zinc-400">
          Columns: <code>name</code>, <code>career_page_url</code>, and optionally <code>website</code> and <code>priority</code> (high, medium, standard or 6, 12, 24). Up to 5,000
          companies a file. You&apos;ll see what will be added before anything is saved.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className={`${button} inline-flex items-center`}>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
            {csv ? csv.name : "Choose file"}
          </label>
          {!csv && (
            <button className={button} onClick={useFeedCompanies} title="The companies whose boards the daily early-career feeds read; here every US and Canada role is monitored">
              Use the daily-feed companies
            </button>
          )}
          <button className={button} disabled={!csv || busy === "preview"} onClick={() => runImport(true)}>
            {busy === "preview" ? "Checking…" : "Preview"}
          </button>
          {preview && preview.accepted.length > 0 && (
            <button className={primary} disabled={busy === "import"} onClick={() => runImport(false)}>
              {busy === "import" ? "Importing…" : `Import ${preview.accepted.length.toLocaleString("en-US")} ${preview.accepted.length === 1 ? "company" : "companies"}`}
            </button>
          )}
        </div>
        {preview && (
          <div className="mt-3 text-xs text-gray-600 dark:text-zinc-300">
            <p>
              {preview.total.toLocaleString("en-US")} rows: <span className="font-semibold text-green-700 dark:text-green-400">{preview.accepted.length.toLocaleString("en-US")} new</span>,{" "}
              {preview.skipped.length.toLocaleString("en-US")} skipped.
            </p>
            {preview.skipped.length > 0 && (
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-xl bg-gray-50 dark:bg-white/[0.03] p-3">
                {preview.skipped.slice(0, 200).map((s) => (
                  <li key={s.row}>
                    <span className="tabular-nums text-gray-400">Row {s.row}</span> {s.name && <span className="font-medium">{s.name}: </span>}
                    {s.reason}
                  </li>
                ))}
                {preview.skipped.length > 200 && <li className="text-gray-400">and {preview.skipped.length - 200} more</li>}
              </ul>
            )}
          </div>
        )}
      </div>

      {message && (
        <button onClick={() => setMessage("")} className="rounded-xl bg-gray-900 dark:bg-white px-3.5 py-2.5 text-left text-xs text-white dark:text-black cursor-pointer">
          {message}
        </button>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className={input}
          placeholder="Search companies or addresses"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          aria-label="Search companies"
        />
        <select
          className={`${input} sm:w-44`}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(0);
          }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="failed">Failing</option>
        </select>
      </div>

      {!data ? (
        <p className="py-10 text-center text-sm text-gray-400">Loading…</p>
      ) : data.companies.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-200 dark:border-zinc-800 px-6 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">
          {data.counts.total ? "No companies match." : "No companies yet. Add one or import a CSV."}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {data.companies.map((c) => (
            <li key={c.id} className={card}>
              {editing === c.id ? (
                <>
                  <CompanyFields draft={editDraft} onChange={setEditDraft} />
                  <div className="mt-2 flex justify-end gap-2">
                    <button className={button} onClick={() => setEditing(null)}>
                      Cancel
                    </button>
                    <button className={primary} disabled={busy === `edit:${c.id}`} onClick={() => save(c.id)}>
                      {busy === `edit:${c.id}` ? "Saving…" : "Save"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100">{c.name}</p>
                      <span className="rounded-full bg-gray-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:text-zinc-300">
                        {TYPE_LABEL[c.careerPageType] ?? c.careerPageType}
                      </span>
                      {c.status !== "active" && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            c.status === "failed" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300" : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                          }`}
                        >
                          {c.status === "failed" ? `Failing (${c.consecutiveFailures})` : "Paused"}
                        </span>
                      )}
                    </div>
                    <a href={c.careerPageUrl} target="_blank" rel="noopener noreferrer" className="mt-0.5 block truncate text-xs text-[#1d9bf0] hover:underline">
                      {c.careerPageUrl}
                    </a>
                    <p className="mt-1 text-[11px] text-gray-500 dark:text-zinc-400">
                      {PRIORITY_LABEL[c.priority]} · {when(c.lastCheckedAt)}
                      {c.lastOutcome && (
                        <span className={good(c.lastOutcome) ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>
                          {" "}
                          · {OUTCOME_LABEL[c.lastOutcome] ?? c.lastOutcome}
                          {c.lastStatusCode ? ` (${c.lastStatusCode})` : ""}
                        </span>
                      )}
                      {c.lastOutcome && good(c.lastOutcome) && ` · ${c.lastJobCount} jobs, ${c.lastRegionJobCount} in US/Canada`}
                      {c.source === "csv" ? " · from CSV" : c.source === "discovered" ? " · found automatically" : ""}
                    </p>
                    {c.lastError && !good(c.lastOutcome) && <p className="mt-1 text-[11px] text-red-700 dark:text-red-400">{c.lastError}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                    <button className={primary} disabled={busy === `check:${c.id}`} onClick={() => check(c)}>
                      {busy === `check:${c.id}` ? "Checking…" : "Check now"}
                    </button>
                    <button className={button} onClick={() => toggleLogs(c.id)} aria-expanded={logsFor === c.id}>
                      {logsFor === c.id ? "Hide log" : "Log"}
                    </button>
                    <button
                      className={button}
                      onClick={() => {
                        setEditing(c.id);
                        setEditDraft({ name: c.name, careerPageUrl: c.careerPageUrl, website: c.website, priority: c.priority });
                      }}
                    >
                      Edit
                    </button>
                    <button className={button} disabled={busy === `status:${c.id}`} onClick={() => setCompanyStatus(c, c.status === "active" ? "paused" : "active")}>
                      {c.status === "paused" ? "Resume" : c.status === "failed" ? "Retry" : "Pause"}
                    </button>
                    <button className={button} disabled={busy === `remove:${c.id}`} onClick={() => remove(c)} aria-label={`Remove ${c.name}`}>
                      Remove
                    </button>
                  </div>
                </div>
              )}
              {logsFor === c.id && (
                <div className="mt-3 border-t border-gray-100 dark:border-zinc-800 pt-3">
                  {logs === null ? (
                    <p className="text-[11px] text-gray-400">Loading…</p>
                  ) : logs.length === 0 ? (
                    <p className="text-[11px] text-gray-500 dark:text-zinc-400">Not checked yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-[11px] text-gray-600 dark:text-zinc-300">
                      {logs.map((l) => (
                        <li key={l.id} className="flex flex-wrap gap-x-2">
                          <span className="tabular-nums text-gray-400">{new Date(l.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
                          <span className={good(l.outcome) ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}>{describe(l)}</span>
                          <span className="text-gray-400">{l.trigger === "manual" ? "by hand" : "scheduled"}</span>
                          {l.error && <span className="basis-full text-gray-500 dark:text-zinc-400">{l.error}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {data && pages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-zinc-400">
          <button className={button} disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span className="tabular-nums">
            Page {page + 1} of {pages} · {data.matching.toLocaleString("en-US")} companies
          </span>
          <button className={button} disabled={page + 1 >= pages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      )}
      </>
      )}
    </div>
  );
}
