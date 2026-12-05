"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { dayLabel } from "@/components/feed/analytics";
import { type MonetizationRequirement, type MonetizationStatus } from "@/lib/monetization";

const whole = new Intl.NumberFormat("en");

const GOALS: { key: MonetizationRequirement; label: string; icon: string }[] = [
  { key: "impressions", label: "Times people saw your posts", icon: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z" },
  { key: "views", label: "Times people opened your posts", icon: "M15 3h6v6M10 14L21 3M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" },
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
    fetch("/api/feed/monetization", { cache: "no-store" })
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

  const met = data ? GOALS.filter((g) => data.requirements[g.key].value >= data.requirements[g.key].target).length : 0;

  return (
    <main className="min-h-screen w-full px-4 pt-6 pb-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400 dark:text-zinc-500">Monetization</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-balance">Get paid for your posts</h1>
      <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-gray-500 dark:text-zinc-400">
        Reach both goals within 3 months and we&apos;ll pay you on the 1st of every month.
      </p>

      {error && !data && <p className="mt-8 text-sm text-gray-500 dark:text-zinc-400">Couldn&apos;t load your progress. Refresh to try again.</p>}

      {!data && !error && (
        <div className="mt-8 flex flex-col gap-3" aria-hidden="true">
          <div className="h-28 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-44 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
            <div className="h-44 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          </div>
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
            <span className="hidden shrink-0 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold tabular-nums text-gray-600 sm:block dark:border-zinc-700 dark:text-zinc-300">
              {met} of {GOALS.length} goals
            </span>
          </section>

          {/* Goals */}
          <section aria-label="Goals" className="grid gap-3 sm:grid-cols-2">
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
                    <span>{done ? "Done" : `${whole.format(goal.target - goal.value)} to go`}</span>
                  </div>
                </article>
              );
            })}
          </section>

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
