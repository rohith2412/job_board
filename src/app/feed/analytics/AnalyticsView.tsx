"use client";
/* eslint-disable @next/next/no-img-element -- post photos are stored on R2 */

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import Avatar from "@/components/feed/Avatar";
import AreaChart, { Sparkline } from "@/components/feed/AreaChart";
import { change, dayLabel, fmt, pct, type Analytics, type Metric, type PostRow } from "@/components/feed/analytics";

const RANGES = [
  { days: 7, label: "7D" },
  { days: 28, label: "28D" },
  { days: 90, label: "90D" },
];

const CARDS: { metric: Metric; label: string; hint: string; icon: string }[] = [
  { metric: "impressions", label: "Impressions", hint: "Times your posts were seen in a feed", icon: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z" },
  { metric: "views", label: "Post views", hint: "Times someone opened one of your posts", icon: "M15 3h6v6M10 14L21 3M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" },
  { metric: "profileViews", label: "Profile views", hint: "Times someone opened your profile", icon: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" },
  { metric: "likes", label: "Likes", hint: "Likes on your posts", icon: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" },
  { metric: "comments", label: "Comments", hint: "Comments and replies on your posts", icon: "M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" },
  { metric: "saves", label: "Saves", hint: "Times your posts were saved", icon: "M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" },
];

type Sort = "impressions" | "engagement" | "newest";

function Delta({ value, previous }: { value: number; previous: number }) {
  if (!value && !previous) return null;
  const c = change(value, previous);
  if (c === null) return <span className="rounded-full bg-[#1d9bf0]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#1d9bf0]">New</span>;
  if (c === 0) return <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-500 dark:bg-white/10 dark:text-zinc-400">0%</span>;
  const up = c > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
        up ? "bg-[#1d9bf0]/10 text-[#1a8cd8] dark:text-[#4db4f5]" : "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
      }`}
    >
      <span aria-hidden="true">{up ? "↑" : "↓"}</span>
      {pct(Math.abs(c))}
      <span className="sr-only">{up ? "up" : "down"} from the previous period</span>
    </span>
  );
}

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4 p-4" aria-hidden="true">
      <div className="h-40 rounded-3xl bg-gray-100 dark:bg-zinc-900" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-gray-100 dark:bg-zinc-900" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-gray-100 dark:bg-zinc-900" />
    </div>
  );
}

export default function AnalyticsView() {
  const { data: session, status } = useSession();
  const [days, setDays] = useState(28);
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState(false);
  const [metric, setMetric] = useState<Metric>("impressions");
  const [sort, setSort] = useState<Sort>("impressions");
  const [loadedFor, setLoadedFor] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch(`/api/feed/analytics?days=${days}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Analytics) => {
        if (cancelled) return;
        setData(d);
        setError(false);
        setLoadedFor(days);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [days, status, attempt]);

  const posts = useMemo(() => {
    const list = [...(data?.posts ?? [])];
    if (sort === "impressions") list.sort((a, b) => b.impressions - a.impressions || b.views - a.views);
    if (sort === "engagement") list.sort((a, b) => (b.engagementRate ?? -1) - (a.engagementRate ?? -1) || b.likes + b.comments - (a.likes + a.comments));
    return list;
  }, [data, sort]);

  if (status === "unauthenticated") {
    return (
      <main className="min-h-screen w-full px-6 py-20 text-center">
        <h1 className="text-2xl font-extrabold">Your analytics</h1>
        <p className="mt-2 text-gray-500 dark:text-zinc-400">Sign in to see who&apos;s seeing your posts.</p>
        <Link href="/login?callbackUrl=/feed/analytics" className="mt-6 inline-block rounded-full bg-gray-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200">
          Sign in
        </Link>
      </main>
    );
  }

  const stale = loadedFor !== days;
  const t = data?.totals;
  const engaged = t ? t.likes.value + t.comments.value + t.saves.value : 0;
  const rate = t && t.impressions.value ? engaged / t.impressions.value : null;
  const prevEngaged = t ? t.likes.previous + t.comments.previous + t.saves.previous : 0;
  const prevRate = t && t.impressions.previous ? prevEngaged / t.impressions.previous : null;
  const card = CARDS.find((c) => c.metric === metric) ?? { label: "New followers" };
  const best = data?.posts.reduce<PostRow | null>((b, p) => (!b || p.impressions > b.impressions ? p : b), null);
  const maxImpressions = Math.max(...posts.map((p) => p.impressions), 1);
  const trackingNote =
    data && (!data.trackingSince || data.trackingSince > data.series[0].day)
      ? `Impressions and views are counted from ${data.trackingSince ? dayLabel(data.trackingSince, { month: "long", day: "numeric" }) : "today"}. Likes, comments, saves and followers include your full history.`
      : null;

  return (
    <main className="min-h-screen w-full pb-10">
      <div className="sticky top-[var(--header-h)] z-30 flex items-center justify-between gap-3 border-b border-gray-100 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0f1113]/90">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">Analytics</h1>
          <p className="text-xs text-gray-500 dark:text-zinc-400">Last {days} days</p>
        </div>
        <div role="radiogroup" aria-label="Time range" className="flex rounded-full bg-gray-100 p-1 dark:bg-white/10">
          {RANGES.map((r) => (
            <button
              key={r.days}
              role="radio"
              aria-checked={days === r.days}
              onClick={() => setDays(r.days)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                days === r.days ? "bg-white text-gray-900 shadow-sm dark:bg-zinc-700 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-100"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && !data && (
        <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
          Couldn&apos;t load your analytics.{" "}
          <button onClick={() => setAttempt((n) => n + 1)} className="font-semibold text-[#1d9bf0] hover:underline cursor-pointer">
            Try again
          </button>
        </p>
      )}
      {!data && !error && <Skeleton />}

      {data && t && (
        <div className={`flex flex-col gap-4 p-3 transition-opacity sm:p-4 ${stale ? "opacity-60" : ""}`}>
          {/* Audience */}
          <section className="rounded-3xl bg-gray-900 p-5 text-white sm:p-6 dark:border dark:border-zinc-800 dark:bg-zinc-900">
            <div className="relative flex items-center gap-3">
              <div className="rounded-full ring-2 ring-white/20">
                <Avatar name={session?.user?.name ?? "You"} image={session?.user?.image ?? ""} size={44} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold">{session?.user?.name ?? "You"}</p>
                <p className="text-xs text-white/60">Creator overview</p>
              </div>
            </div>
            <div className="relative mt-6 flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">Followers</p>
                <p className="mt-1 text-5xl font-extrabold tracking-tight tabular-nums">{fmt(data.followers)}</p>
                <p className="mt-2 flex items-center gap-2 text-sm text-white/70">
                  <span className="font-semibold text-white">+{fmt(t.followers.value)}</span> in the last {days} days
                  <Delta value={t.followers.value} previous={t.followers.previous} />
                </p>
              </div>
              <dl className="grid grid-cols-3 gap-6 text-right">
                {[
                  { label: "Following", value: data.following },
                  { label: "Posts", value: data.postCount },
                  { label: "Engagement", value: rate === null ? "—" : pct(rate) },
                ].map((s) => (
                  <div key={s.label}>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">{s.label}</dt>
                    <dd className="mt-1 text-xl font-bold tabular-nums">{typeof s.value === "number" ? fmt(s.value) : s.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {trackingNote && (
            <p className="flex items-start gap-2 rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-xs leading-relaxed text-gray-600 dark:border-zinc-800 dark:bg-white/[0.03] dark:text-zinc-400">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="mt-0.5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" /></svg>
              <span>{trackingNote} Only real people count: bots and your own views are left out.</span>
            </p>
          )}

          <Link
            href="/feed/monetization"
            className="group flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 transition-colors hover:border-gray-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 dark:bg-white/10">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">Monetization</span>
                <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">See how close you are to unlocking monthly payouts</span>
              </span>
            </span>
            <span aria-hidden="true" className="text-gray-400 transition-transform group-hover:translate-x-0.5 dark:text-zinc-500">→</span>
          </Link>

          {/* Metrics: pick one to chart */}
          <section aria-label="Metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CARDS.map((c) => {
              const active = metric === c.metric;
              return (
                <button
                  key={c.metric}
                  onClick={() => setMetric(c.metric)}
                  aria-pressed={active}
                  title={c.hint}
                  className={`group flex flex-col rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#1d9bf0] bg-white ring-1 ring-[#1d9bf0] dark:bg-zinc-900"
                      : "border-gray-200 bg-white hover:border-gray-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-900"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium text-gray-500 dark:text-zinc-400">
                      <span className={active ? "text-[#1d9bf0]" : ""}>
                        <Icon d={c.icon} size={14} />
                      </span>
                      {c.label}
                    </span>
                  </span>
                  <span className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="text-2xl font-extrabold tracking-tight tabular-nums text-gray-900 dark:text-white">{fmt(t[c.metric].value)}</span>
                    <Delta value={t[c.metric].value} previous={t[c.metric].previous} />
                  </span>
                  <span className="mt-2">
                    <Sparkline values={data.series.map((d) => d[c.metric])} />
                  </span>
                </button>
              );
            })}
          </section>

          {/* Trend */}
          <section className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-gray-500 dark:text-zinc-400">{card.label}</h2>
                <p className="mt-0.5 text-3xl font-extrabold tracking-tight tabular-nums">{fmt(t[metric].value)}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {([...CARDS.map((c) => ({ metric: c.metric, label: c.label })), { metric: "followers" as Metric, label: "Followers" }]).map((c) => (
                  <button
                    key={c.metric}
                    onClick={() => setMetric(c.metric)}
                    aria-pressed={metric === c.metric}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                      metric === c.metric ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-white/10 dark:text-zinc-300 dark:hover:bg-white/15"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4">
              <AreaChart series={data.series} metric={metric} label={metric === "followers" ? "New followers" : card.label} />
            </div>
          </section>

          {/* Highlights */}
          <section className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
              <p className="text-[13px] font-medium text-gray-500 dark:text-zinc-400">Engagement rate</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold tabular-nums">{rate === null ? "—" : pct(rate)}</span>
                {rate !== null && prevRate !== null && <Delta value={rate} previous={prevRate} />}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">Likes, comments and saves per impression</p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
              <p className="text-[13px] font-medium text-gray-500 dark:text-zinc-400">Posts published</p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums">{fmt(data.postsInRange)}</p>
              <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">In the last {days} days</p>
            </div>
            <Link
              href={best && best.impressions ? `/feed/post/${best.id}` : "/feed"}
              className="group rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
            >
              <p className="text-[13px] font-medium text-gray-500 dark:text-zinc-400">Top post</p>
              {best && best.impressions ? (
                <>
                  <p className="mt-1 line-clamp-2 text-sm font-semibold text-gray-900 dark:text-white">{best.text || "Photo post"}</p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">{fmt(best.impressions)} impressions</p>
                </>
              ) : (
                <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Post something and your best performer shows up here.</p>
              )}
            </Link>
          </section>

          {/* Posts */}
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
              <h2 className="font-bold">Your posts</h2>
              <div role="radiogroup" aria-label="Sort posts" className="flex rounded-full bg-gray-100 p-0.5 dark:bg-white/10">
                {(
                  [
                    ["impressions", "Top"],
                    ["engagement", "Engagement"],
                    ["newest", "Newest"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    role="radio"
                    aria-checked={sort === k}
                    onClick={() => setSort(k)}
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      sort === k ? "bg-white text-gray-900 shadow-sm dark:bg-zinc-700 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {posts.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="font-semibold">No posts yet</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Share an update and watch the numbers come in.</p>
                <Link href="/feed" className="mt-4 inline-block rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200">
                  Write a post
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 dark:divide-zinc-800">
                {posts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/feed/post/${p.id}`} className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                      {p.image ? (
                        <img src={p.image} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400 dark:bg-white/5 dark:text-zinc-500">
                          <Icon d="M4 6h16M4 12h16M4 18h10" size={18} />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="line-clamp-1 text-sm font-medium text-gray-900 dark:text-zinc-100">{p.text || "Photo post"}</span>
                          <span className="shrink-0 text-xs text-gray-400 dark:text-zinc-500">{new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                        </span>
                        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/5">
                          <span className="block h-full rounded-full bg-[#1d9bf0]" style={{ width: `${(p.impressions / maxImpressions) * 100}%` }} />
                        </span>
                        <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 tabular-nums dark:text-zinc-400">
                          <span><b className="font-semibold text-gray-900 dark:text-white">{fmt(p.impressions)}</b> impressions</span>
                          <span><b className="font-semibold text-gray-900 dark:text-white">{fmt(p.views)}</b> views</span>
                          <span><b className="font-semibold text-gray-900 dark:text-white">{fmt(p.likes)}</b> likes</span>
                          <span><b className="font-semibold text-gray-900 dark:text-white">{fmt(p.comments)}</b> comments</span>
                          <span><b className="font-semibold text-gray-900 dark:text-white">{fmt(p.saves)}</b> saves</span>
                          {p.engagementRate !== null && <span><b className="font-semibold text-gray-900 dark:text-white">{pct(p.engagementRate)}</b> engagement</span>}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
