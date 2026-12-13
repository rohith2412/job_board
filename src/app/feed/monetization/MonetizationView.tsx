"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { dayLabel } from "@/components/feed/analytics";
import { MONETIZATION, addDays, type MonetizationStatus } from "@/lib/monetization";

// Plain numbers, like 5000, without thousands separators.
const whole = new Intl.NumberFormat("en", { useGrouping: false });

const LOCK = "M7 11V7a5 5 0 0110 0v4M5 11h14v10H5z";
const CHECK = "M20 6L9 17l-5-5";

function Icon({ d, size = 18, className = "" }: { d: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const card = "rounded-2xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60";

// The payout page: two steps to qualify, and a calendar of the days you posted.
export default function MonetizationView() {
  const { status } = useSession();
  const [data, setData] = useState<MonetizationStatus | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    fetch(`/api/feed/monetization?tz=${encodeURIComponent(tz)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: MonetizationStatus) => !cancelled && setData(d))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "unauthenticated") {
    return (
      <main className="min-h-screen w-full px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Get paid for your posts</h1>
        <Link href="/login?callbackUrl=/feed/monetization" className="mt-6 inline-block rounded-full bg-gray-900 px-6 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-black">
          Sign in
        </Link>
      </main>
    );
  }

  const { impressions, streak } = MONETIZATION.requirements;

  return (
    <main className="min-h-screen w-full px-4 pt-6 pb-12 sm:px-6">
      <h1 className="text-[28px] font-extrabold leading-tight tracking-tight">Get paid for your posts</h1>
      <p className="mt-1.5 text-[15px] text-gray-500 dark:text-zinc-400">Do these 2 things and we&apos;ll pay you on the 1st of every month.</p>

      {error && !data && <p className="mt-8 text-sm text-gray-500 dark:text-zinc-400">Couldn&apos;t load your progress. Refresh to try again.</p>}

      {!data && !error && (
        <div className="mt-6 flex flex-col gap-3" aria-hidden="true">
          <div className="h-56 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          <div className="h-48 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
        </div>
      )}

      {data && (
        <div className="mt-6 flex flex-col gap-3">
          <section className={card} aria-label="What you need">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-5 py-3.5 dark:border-zinc-800">
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold ${
                  data.eligible ? "bg-[#1d9bf0] text-white" : "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-zinc-200"
                }`}
              >
                <Icon d={data.eligible ? CHECK : LOCK} size={14} />
                {data.eligible ? "You're getting paid" : "Not getting paid yet"}
              </span>
              <span className="text-sm text-gray-500 dark:text-zinc-400">
                Next payday: <span className="font-semibold text-gray-900 dark:text-white">{dayLabel(data.nextPayout, { month: "short", day: "numeric" })}</span>
              </span>
            </div>
            <ol className="divide-y divide-gray-100 px-5 dark:divide-zinc-800">
              <Step
                n={1}
                title={`Get ${whole.format(impressions)} views`}
                note="Views on your posts in the last 3 months"
                value={data.requirements.impressions.value}
                target={impressions}
              />
              <Step
                n={2}
                title={`Post every day for ${streak} days`}
                note="Miss a day and it starts over from 0"
                value={data.requirements.streak.value >= streak ? streak : data.currentStreak}
                target={streak}
              />
            </ol>
          </section>

          <PostingCalendar calendar={data.calendar} today={data.today} current={data.currentStreak} />
        </div>
      )}
    </main>
  );
}

function Step({ n, title, note, value, target }: { n: number; title: string; note: string; value: number; target: number }) {
  const done = value >= target;
  const share = Math.min(value / target, 1);
  return (
    <li className="flex gap-3.5 py-4">
      <span
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          done ? "bg-[#1d9bf0] text-white" : "bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-zinc-300"
        }`}
        aria-label={done ? "Done" : `Step ${n}`}
      >
        {done ? <Icon d={CHECK} size={14} /> : n}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-bold leading-snug">{title}</p>
          <p className="shrink-0 text-sm tabular-nums text-gray-500 dark:text-zinc-400">
            <span className="text-base font-bold text-gray-900 dark:text-white">{whole.format(Math.min(value, target))}</span> / {whole.format(target)}
          </p>
        </div>
        <p className="text-sm text-gray-500 dark:text-zinc-400">{note}</p>
        <div
          role="progressbar"
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={target}
          aria-valuenow={Math.min(value, target)}
          className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
        >
          <div className="h-full rounded-full bg-[#1d9bf0] transition-[width] duration-700" style={{ width: `${Math.max(share * 100, value ? 1.5 : 0)}%` }} />
        </div>
      </div>
    </li>
  );
}

// GitHub-style grid of the last 26 weeks: a column per week (Sunday on top), darker for more posts that day.
const LEVELS = [
  "bg-gray-100 dark:bg-white/[0.09]",
  "bg-emerald-200 dark:bg-emerald-900",
  "bg-emerald-400 dark:bg-emerald-700",
  "bg-emerald-500 dark:bg-emerald-500",
  "bg-emerald-700 dark:bg-emerald-300",
];
const level = (n: number) => (n <= 0 ? 0 : n >= 4 ? 4 : n);

function PostingCalendar({ calendar, today, current }: { calendar: Record<string, number>; today: string; current: number }) {
  const weeks = MONETIZATION.calendarDays / 7;
  // Start on the Sunday so each column is one week, ending with the week of today.
  const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = addDays(today, -((weeks - 1) * 7 + todayDow));
  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const postedToday = Boolean(calendar[today]);
  const hint = postedToday
    ? `You posted today. Come back tomorrow for day ${current + 1}.`
    : current
      ? `Post today to keep your ${current}-day run going.`
      : "Post today to start your run.";

  return (
    <section className={`${card} p-5`} aria-label="Your posting days">
      <p className="font-bold">Your posting days</p>
      <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400">{hint}</p>

      <div className="mt-4 flex gap-2">
        {/* Weekday labels, on alternate rows like GitHub */}
        <div className="flex shrink-0 flex-col text-[10px] leading-none text-gray-400 dark:text-zinc-500">
          <span className="mb-1.5 h-2.5" />
          <div className="grid flex-1 grid-rows-7 gap-[3px]">
            {["", "Mon", "", "Wed", "", "Fri", ""].map((d, i) => (
              <span key={i} className="flex items-center">
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {/* Month labels over the week each month starts in */}
          <div className="mb-1.5 grid h-2.5 gap-[3px] text-[10px] leading-none text-gray-400 dark:text-zinc-500" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
            {columns.map((days, w) => {
              const prev = w > 0 ? columns[w - 1][0] : null;
              const show = (!prev || days[0].slice(5, 7) !== prev.slice(5, 7)) && w < weeks - 2;
              return (
                <span key={days[0]} className="overflow-visible whitespace-nowrap">
                  {show ? dayLabel(days[0], { month: "short" }) : ""}
                </span>
              );
            })}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridAutoColumns: "minmax(0, 1fr)" }}>
            {columns.flat().map((day) => {
              if (day > today) return <span key={day} className="block aspect-square" />;
              const n = calendar[day] ?? 0;
              return (
                <span
                  key={day}
                  title={`${n ? `${n} ${n === 1 ? "post" : "posts"}` : "No posts"} on ${dayLabel(day, { month: "short", day: "numeric", year: "numeric" })}`}
                  className={`block aspect-square rounded-[3px] ${LEVELS[level(n)]} ${day === today ? "ring-1 ring-inset ring-gray-900/50 dark:ring-white/60" : ""}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1 text-xs text-gray-500 dark:text-zinc-400">
        Less
        {LEVELS.map((c, i) => (
          <span key={i} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
        ))}
        More
      </div>
    </section>
  );
}
