"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminRules } from "@/lib/firewall/admin-rules";
import type { FirewallSummary } from "@/lib/firewall-store";

type Data = Omit<FirewallSummary, "topAddresses" | "recent"> & {
  topAddresses: (FirewallSummary["topAddresses"][number] & { lastSeen: string })[];
  recent: (FirewallSummary["recent"][number] & { lastSeen: string })[];
  rules: AdminRules;
  mode: "block" | "log" | "off";
  saving: boolean;
  you: { ip: string; country: string };
};

// Plain words for the firewall's reasons (src/lib/firewall).
const REASONS: Record<string, string> = {
  country: "Blocked country",
  tool: "Scraping tool",
  "fake browser": "Fake browser",
  "made-up Chrome version": "Fake Chrome version",
  "no user agent": "No browser name",
  "blocked address": "Blocked address",
  "fake google crawler": "Pretended to be Google",
  "fake bing crawler": "Pretended to be Bing",
  "bot trap": "Opened the bot trap",
  "too many pages": "Too many pages, too fast",
};
const reasonLabel = (r: string) => REASONS[r.replace(/^banned: /, "")] ?? r;

const countryNames = typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (c: string) => {
  if (!c || c === "?") return "Unknown";
  try {
    return countryNames?.of(c) ?? c;
  } catch {
    return c;
  }
};

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// The /24 an IPv4 address is in, for blocking a whole neighbourhood a scraper rotates through.
const neighbourhoodOf = (ip: string) => (/^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip.replace(/\.\d+$/, ".0/24") : null);

const RANGES = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
];

// Kept between tab switches, so coming back shows the last numbers at once while fresh ones load.
const cache = new Map<number, Data>();

const card = "rounded-2xl border border-gray-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60";
const heading = "mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-zinc-500";
const smallButton =
  "shrink-0 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50";

function Bars({ rows }: { rows: { label: string; count: number; hint?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <p className="py-4 text-center text-sm text-gray-400 dark:text-zinc-500">Nothing yet</p>;
  return (
    <div className="flex flex-col gap-2">
      {rows.map((r) => (
        <div key={r.label} title={r.hint}>
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate text-gray-700 dark:text-zinc-300">{r.label}</span>
            <span className="tabular-nums font-medium text-gray-900 dark:text-zinc-100">{r.count.toLocaleString("en-US")}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
            <div className="h-full rounded-full bg-gray-900 dark:bg-zinc-200" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FirewallPanel() {
  const [range, setRange] = useState(7);
  const [data, setData] = useState<Data | null>(() => cache.get(7) ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [newCountry, setNewCountry] = useState("");

  const load = useCallback(async (days: number) => {
    try {
      const res = await fetch(`/api/admin/firewall?range=${days}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const d = (await res.json()) as Data;
      cache.set(days, d);
      setData(d);
      setError("");
    } catch {
      setError("Couldn't load the firewall. Try again in a moment.");
    }
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/firewall?range=${range}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : Promise.reject()))
      .then((d) => {
        if (!alive) return;
        cache.set(range, d);
        setData(d);
        setError("");
      })
      .catch(() => alive && setError("Couldn't load the firewall. Try again in a moment."));
    // Fresh numbers every minute while the tab is open and visible.
    const id = window.setInterval(() => document.visibilityState === "visible" && load(range), 60_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [range, load]);

  function pickRange(days: number) {
    setRange(days);
    setData(cache.get(days) ?? data);
  }

  async function change(action: string, value: string, done: string) {
    setBusy(`${action}:${value}`);
    setNotice("");
    try {
      const res = await fetch("/api/admin/firewall", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, value }),
      });
      const body = await res.json();
      if (!res.ok) {
        setNotice(body.error || "That didn't work.");
      } else {
        setData((d) => (d ? { ...d, rules: body.rules } : d));
        for (const [k, v] of cache) cache.set(k, { ...v, rules: body.rules });
        setNotice(`${done} It reaches the whole site within five minutes.`);
      }
    } catch {
      setNotice("That didn't work. Check your connection.");
    }
    setBusy(null);
  }

  if (!data) {
    return (
      <div className="px-4 py-10 text-center text-sm text-gray-400 dark:text-zinc-500 sm:px-6">
        {error || <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-800 dark:border-t-zinc-200" />}
      </div>
    );
  }

  const { rules } = data;
  const share = data.requests ? Math.round((data.blocked / data.requests) * 1000) / 10 : 0;
  const youAllowed = rules.allowAddresses.includes(data.you.ip);
  const maxDay = Math.max(1, ...data.days.map((d) => d.requests));
  const isBusy = (action: string, value: string) => busy === `${action}:${value}`;

  return (
    <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      {/* Range and status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-gray-100 p-1 dark:bg-white/10">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => pickRange(r.days)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${range === r.days ? "bg-white text-gray-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-100" : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${data.mode === "block" ? "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300" : "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${data.mode === "block" ? "bg-green-500" : "bg-amber-500"}`} />
          {data.mode === "block" ? "Firewall on: blocking" : data.mode === "log" ? "Watching only: nothing is blocked" : "Firewall off"}
        </span>
      </div>
      {!data.saving && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
          This copy of the site doesn&apos;t save firewall records (only the live site does), so these numbers may be empty.
        </p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}

      {/* Headline numbers */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Requests checked", value: data.requests.toLocaleString("en-US") },
          { label: "Blocked", value: data.blocked.toLocaleString("en-US"), sub: data.requests ? `${share}% of requests` : undefined },
          { label: "Addresses blocked", value: data.addresses.toLocaleString("en-US") },
        ].map((s) => (
          <div key={s.label} className={card}>
            <p className="text-[11px] text-gray-500 dark:text-zinc-400 sm:text-xs">{s.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums text-gray-900 dark:text-zinc-100 sm:text-2xl">{s.value}</p>
            {s.sub && <p className="text-[11px] text-gray-400 dark:text-zinc-500">{s.sub}</p>}
          </div>
        ))}
      </div>

      {/* Day by day */}
      {data.days.length > 1 && (
        <div className={card}>
          <p className={heading}>Day by day</p>
          <div className="flex h-28 items-end gap-1" role="img" aria-label="Requests and blocked requests per day">
            {data.days.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${d.requests.toLocaleString("en-US")} requests, ${d.blocked.toLocaleString("en-US")} blocked`}>
                <div className="relative w-full rounded-t bg-gray-200 dark:bg-white/15" style={{ height: `${(d.requests / maxDay) * 100}%` }}>
                  <div className="absolute inset-x-0 bottom-0 rounded-t bg-red-500/80" style={{ height: d.requests ? `${(d.blocked / d.requests) * 100}%` : 0 }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-gray-400 dark:text-zinc-500">
            <span>{data.days[0].day}</span>
            <span className="flex gap-3">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-gray-200 dark:bg-white/15" />Let in</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500/80" />Blocked</span>
            </span>
            <span>{data.days[data.days.length - 1].day}</span>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className={card}>
          <p className={heading}>Why they were blocked</p>
          <Bars rows={data.reasons.map((r) => ({ label: reasonLabel(r.reason), count: r.count }))} />
        </div>
        <div className={card}>
          <p className={heading}>Where blocked requests came from</p>
          <Bars rows={data.countries.map((c) => ({ label: countryName(c.country), count: c.count, hint: c.country }))} />
        </div>
        <div className={card}>
          <p className={heading}>Crawlers let in</p>
          <Bars rows={data.crawlers.map((c) => ({ label: c.name, count: c.count }))} />
        </div>
      </div>

      {/* Top blocked addresses, with one-tap rules */}
      <div className={card}>
        <p className={heading}>Most-blocked addresses</p>
        {data.topAddresses.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400 dark:text-zinc-500">Nothing blocked in this period</p>
        ) : (
          <div className="-mx-4 divide-y divide-gray-100 dark:divide-zinc-800">
            {data.topAddresses.map((a) => {
              const blockedNow = rules.blockAddresses.includes(a.ip);
              const area = neighbourhoodOf(a.ip);
              const areaBlocked = area ? rules.blockAddresses.includes(area) : false;
              return (
                <div key={a.ip} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-sm">
                      <span className="font-mono text-gray-900 dark:text-zinc-100">{a.ip || "unknown"}</span>
                      <span className="text-xs text-gray-400 dark:text-zinc-500">{countryName(a.country)}</span>
                      <span className="ml-auto text-xs font-semibold tabular-nums text-gray-900 dark:text-zinc-100 sm:ml-0">{a.count.toLocaleString("en-US")}×</span>
                    </p>
                    <p className="truncate text-[11px] text-gray-500 dark:text-zinc-400" title={a.userAgent}>
                      {a.reasons.map(reasonLabel).join(", ")} · {ago(a.lastSeen)} · {a.userAgent || "no browser name"}
                    </p>
                  </div>
                  {a.ip && (
                    <div className="flex gap-1.5">
                      <button
                        disabled={isBusy(blockedNow ? "unblock" : "block", a.ip)}
                        onClick={() => change(blockedNow ? "unblock" : "block", a.ip, blockedNow ? `Unblocked ${a.ip}.` : `Blocked ${a.ip}.`)}
                        className={`${smallButton} ${blockedNow ? "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-white/10 dark:text-zinc-300" : "bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300"}`}
                      >
                        {blockedNow ? "Unblock" : "Block"}
                      </button>
                      {area && !areaBlocked && (
                        <button
                          disabled={isBusy("block", area)}
                          onClick={() => change("block", area, `Blocked every address in ${area}.`)}
                          title={`Blocks all 256 addresses in ${area}, which scrapers rotate through`}
                          className={`${smallButton} bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300`}
                        >
                          Block {area}
                        </button>
                      )}
                      <button
                        disabled={isBusy("allow", a.ip)}
                        onClick={() => change("allow", a.ip, `${a.ip} will always be let in.`)}
                        title="A real person or a service you trust"
                        className={`${smallButton} bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-white/10 dark:text-zinc-300`}
                      >
                        Always allow
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rules */}
      <div className={card}>
        <p className={heading}>Your rules</p>
        {notice && <p className="mb-3 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-700 dark:bg-white/5 dark:text-zinc-300">{notice}</p>}

        {data.you.ip && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-gray-50 px-3 py-2.5 text-xs dark:bg-white/5">
            <span className="text-gray-600 dark:text-zinc-400">
              Your address: <span className="font-mono text-gray-900 dark:text-zinc-100">{data.you.ip}</span>
              {data.you.country && ` (${countryName(data.you.country)})`}
            </span>
            {youAllowed ? (
              <span className="text-green-700 dark:text-green-300">always let in ✓</span>
            ) : (
              <button
                disabled={isBusy("allow", data.you.ip)}
                onClick={() => change("allow", data.you.ip, "Your address will always be let in.")}
                className={`${smallButton} bg-gray-900 text-white hover:bg-gray-700 dark:bg-white dark:text-black`}
              >
                Always let me in
              </button>
            )}
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <p className="mb-2 text-xs font-medium text-gray-700 dark:text-zinc-300">Blocked countries</p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {rules.blockCountries.length === 0 && <span className="text-xs text-gray-400 dark:text-zinc-500">None</span>}
              {rules.blockCountries.map((c) => (
                <button
                  key={c}
                  disabled={isBusy("unblockCountry", c)}
                  onClick={() => change("unblockCountry", c, `${countryName(c)} is no longer blocked.`)}
                  title="Unblock"
                  className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs text-red-800 hover:bg-red-100 cursor-pointer dark:bg-red-500/10 dark:text-red-300"
                >
                  {countryName(c)} <span aria-hidden="true">×</span>
                  <span className="sr-only">Unblock</span>
                </button>
              ))}
            </div>
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (newCountry.trim()) change("blockCountry", newCountry, `${countryName(newCountry.trim().toUpperCase())} is blocked.`).then(() => setNewCountry(""));
              }}
            >
              <input
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                placeholder="Country code, like RU"
                maxLength={2}
                aria-label="Country code to block"
                className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs uppercase dark:border-zinc-800 dark:bg-zinc-900"
              />
              <button className={`${smallButton} bg-gray-900 text-white dark:bg-white dark:text-black`}>Block</button>
            </form>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-gray-700 dark:text-zinc-300">Blocked addresses</p>
            <div className="mb-2 flex flex-col gap-1">
              {rules.blockAddresses.length === 0 && <span className="text-xs text-gray-400 dark:text-zinc-500">None yet</span>}
              {rules.blockAddresses.map((a) => (
                <div key={a} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-gray-800 dark:text-zinc-200">{a}</span>
                  <button disabled={isBusy("unblock", a)} onClick={() => change("unblock", a, `Unblocked ${a}.`)} className="text-gray-400 hover:text-gray-900 cursor-pointer dark:hover:text-zinc-100">
                    Unblock
                  </button>
                </div>
              ))}
            </div>
            <form
              className="flex gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                if (newAddress.trim()) change("block", newAddress, `Blocked ${newAddress.trim()}.`).then(() => setNewAddress(""));
              }}
            >
              <input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="1.2.3.4 or 1.2.3.0/24"
                aria-label="Address to block"
                className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <button className={`${smallButton} bg-gray-900 text-white dark:bg-white dark:text-black`}>Block</button>
            </form>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-gray-700 dark:text-zinc-300">Always let in</p>
            <div className="flex flex-col gap-1">
              {rules.allowAddresses.length === 0 && <span className="text-xs text-gray-400 dark:text-zinc-500">None yet</span>}
              {rules.allowAddresses.map((a) => (
                <div key={a} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-gray-800 dark:text-zinc-200">
                    {a}
                    {a === data.you.ip && <span className="ml-1 font-sans text-gray-400">(you)</span>}
                  </span>
                  <button disabled={isBusy("unallow", a)} onClick={() => change("unallow", a, `${a} is checked like everyone else again.`)} className="text-gray-400 hover:text-gray-900 cursor-pointer dark:hover:text-zinc-100">
                    Remove
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-gray-400 dark:text-zinc-500">These are never blocked, even by the automatic rules.</p>
          </div>
        </div>
      </div>

      {/* Recent */}
      <div className={card}>
        <p className={heading}>Latest blocks</p>
        {data.recent.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400 dark:text-zinc-500">Nothing yet</p>
        ) : (
          <div className="-mx-4 divide-y divide-gray-100 text-xs dark:divide-zinc-800">
            {data.recent.map((r, i) => (
              <div key={`${r.ip}-${r.reason}-${i}`} className="flex items-center gap-3 px-4 py-2">
                <span className="w-16 shrink-0 text-gray-400 dark:text-zinc-500">{ago(r.lastSeen)}</span>
                <span className="w-32 shrink-0 truncate font-mono text-gray-800 dark:text-zinc-200">{r.ip || "unknown"}</span>
                <span className="hidden w-12 shrink-0 text-gray-500 dark:text-zinc-400 sm:block">{r.country || "?"}</span>
                <span className="w-40 shrink-0 truncate text-gray-700 dark:text-zinc-300">{reasonLabel(r.reason)}</span>
                <span className="hidden min-w-0 flex-1 truncate text-gray-400 dark:text-zinc-500 md:block" title={r.userAgent}>
                  {r.path} · {r.userAgent}
                </span>
                <span className="ml-auto shrink-0 tabular-nums text-gray-600 dark:text-zinc-400">{r.count}×</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
