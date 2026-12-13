"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { dayLabel } from "@/components/feed/analytics";
import { MONETIZATION, addDays, type MonetizationRequirement, type MonetizationStatus } from "@/lib/monetization";

// Plain numbers, like 5000, without thousands separators.
const whole = new Intl.NumberFormat("en", { useGrouping: false });

const GOALS: { key: MonetizationRequirement; label: string; unit: string; icon: string }[] = [
  { key: "impressions", label: "Times people saw your posts", unit: "", icon: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z" },
];

const LOCK = "M7 11V7a5 5 0 0110 0v4M5 11h14v10H5z";
const CHECK = "M20 6L9 17l-5-5";
const CALENDAR = "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z";

function Icon({ d, size = 18, className = "" }: { d: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const card = "rounded-2xl border border-gray-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60";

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

  return (
    <main className="min-h-screen w-full px-4 pt-6 pb-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-zinc-500">Monetization</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-balance">Get paid for your posts</h1>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-gray-500 dark:text-zinc-400">
        Get your posts seen {whole.format(MONETIZATION.requirements.impressions)} times and post every day for {MONETIZATION.requirements.streak} days in a row,
        both within 3 months, and we&apos;ll pay you on the 1st of every month.
      </p>

      {error && !data && <p className="mt-8 text-sm text-gray-500 dark:text-zinc-400">Couldn&apos;t load your progress. Refresh to try again.</p>}

      {!data && !error && (
        <div className="mt-8 flex flex-col gap-3" aria-hidden="true">
          <div className="h-28 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          <div className="h-44 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
        </div>
      )}

      {data && (
        <div className="mt-8 flex flex-col gap-3">
          {/* Eligibility */}
          <section className={`${card} flex items-center gap-4 p-5`}>
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                data.eligible ? "bg-[#1d9bf0] text-white" : "bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-zinc-300"
              }`}
            >
              <Icon d={data.eligible ? CHECK : LOCK} size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold leading-snug">{data.eligible ? "You're eligible" : "You're not eligible yet"}</p>
              <p className="text-sm text-gray-500 dark:text-zinc-400">
                {data.eligible ? "You've reached both goals. You'll get paid on the 1st of every month." : "Reach both goals below to start getting paid."}
              </p>
            </div>
          </section>

          {/* Goals */}
          <section aria-label="Goals" className="grid gap-3">
            {GOALS.map((g) => {
              const goal = data.requirements[g.key];
              const done = goal.value >= goal.target;
              const share = Math.min(goal.value / goal.target, 1);
              const percent = done ? 100 : Math.floor(share * 100);
              return (
                <article key={g.key} className={`${card} flex flex-col p-5`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-zinc-300">
                      <Icon d={g.icon} size={16} className="text-gray-400 dark:text-zinc-500" />
                      {g.label}
                    </span>
                    {done && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1d9bf0] text-white" aria-label="Done">
                        <Icon d={CHECK} size={12} />
                      </span>
                    )}
                  </div>

                  <p className="mt-5 text-[32px] font-extrabold leading-none tracking-tight tabular-nums">{whole.format(goal.value)}</p>
                  <p className="mt-1.5 text-sm text-gray-500 tabular-nums dark:text-zinc-400">of {whole.format(goal.target)}</p>

                  <div
                    role="progressbar"
                    aria-label={g.label}
                    aria-valuemin={0}
                    aria-valuemax={goal.target}
                    aria-valuenow={Math.min(goal.value, goal.target)}
                    className="mt-5 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
                  >
                    <div className="h-full rounded-full bg-[#1d9bf0] transition-[width] duration-700" style={{ width: `${Math.max(share * 100, goal.value ? 1 : 0)}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-xs tabular-nums text-gray-500 dark:text-zinc-400">
                    <span>{percent}%</span>
                    <span>{done ? "Done" : `${whole.format(goal.target - goal.value)}${g.unit} to go`}</span>
                  </div>
                </article>
              );
            })}
          </section>

          <PostingCalendar calendar={data.calendar} today={data.today} current={data.currentStreak} best={data.requirements.streak.value} />

          {/* Payday */}
          <section className={`${card} flex items-center gap-4 p-5`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-zinc-300">
              <Icon d={CALENDAR} size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-500 dark:text-zinc-400">Next payday</p>
              <p className="font-bold">{dayLabel(data.nextPayout, { month: "long", day: "numeric", year: "numeric" })}</p>
            </div>
            <p className="hidden text-right text-xs text-gray-500 sm:block dark:text-zinc-400">Paid on the 1st
              <br />
              of every month
            </p>
          </section>
        </div>
      )}
    </main>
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

function PostingCalendar({ calendar, today, current, best }: { calendar: Record<string, number>; today: string; current: number; best: number }) {
  const weeks = MONETIZATION.calendarDays / 7;
  // Start on the Sunday so each column is one week, ending with the week of today.
  const todayDow = new Date(`${today}T00:00:00Z`).getUTCDay();
  const start = addDays(today, -((weeks - 1) * 7 + todayDow));
  const windowStart = addDays(today, -(MONETIZATION.windowDays - 1));
  const columns = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const total = Object.values(calendar).reduce((a, b) => a + b, 0);
  const postedToday = Boolean(calendar[today]);
  const target = MONETIZATION.requirements.streak;
  // Done once a full run is on record; until then progress is the run they're on now, since a missed day
  // starts it over.
  const done = best >= target;
  const progress = done ? target : current;
  const share = Math.min(progress / target, 1);

  return (
    <section className={`${card} p-5`} aria-label="Posting streak">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-zinc-300">
          <Icon d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" size={16} className="text-gray-400 dark:text-zinc-500" />
          Days in a row you posted
        </span>
        {done && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1d9bf0] text-white" aria-label="Done">
            <Icon d={CHECK} size={12} />
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-[32px] font-extrabold leading-none tracking-tight tabular-nums">{current}</p>
          <p className="mt-1.5 text-sm text-gray-500 tabular-nums dark:text-zinc-400">of {target} days in a row. Miss a day and it starts over.</p>
        </div>
        <p className="text-sm text-gray-500 dark:text-zinc-400">
          Best in 3 months: <span className="font-semibold text-gray-900 tabular-nums dark:text-white">{best} {best === 1 ? "day" : "days"}</span>
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Days in a row you posted"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={progress}
        className="mt-5 h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10"
      >
        <div className="h-full rounded-full bg-[#1d9bf0] transition-[width] duration-700" style={{ width: `${Math.max(share * 100, progress ? 1 : 0)}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-xs tabular-nums text-gray-500 dark:text-zinc-400">
        <span>{done ? 100 : Math.floor(share * 100)}%</span>
        <span>{done ? "Done" : `${target - current} days to go`}</span>
      </div>

      <p className="mt-6 text-sm text-gray-500 dark:text-zinc-400">
        {whole.format(total)} {total === 1 ? "post" : "posts"} in the last 6 months
      </p>
      <div className="mt-3 flex gap-2">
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
              const outside = day < windowStart;
              return (
                <span
                  key={day}
                  title={`${n ? `${n} ${n === 1 ? "post" : "posts"}` : "No posts"} on ${dayLabel(day, { month: "short", day: "numeric", year: "numeric" })}`}
                  className={`block aspect-square rounded-[3px] ${LEVELS[level(n)]} ${outside ? "opacity-40" : ""} ${day === today ? "ring-1 ring-inset ring-gray-900/50 dark:ring-white/60" : ""}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-zinc-400">
        <span>{postedToday ? "You've posted today. Keep it going tomorrow." : current ? "Post today to keep your streak." : "Post today to start a streak."} Faded days are older than 3 months and don&apos;t count.</span>
        <span className="flex items-center gap-1">
          Less
          {LEVELS.map((c, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-[2px] ${c}`} />
          ))}
          More
        </span>
      </div>
    </section>
  );
}
