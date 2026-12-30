"use client";

// What the Salaries page and each role's page are made of.
import Link from "next/link";
import { useState } from "react";
import Pay from "@/components/Pay";
import { payText, rangeText, type PayCurrency, type PayRow, type PayStat, type TopJob } from "@/lib/salary-text";

const n = (v: number) => v.toLocaleString("en-US");
export const jobs = (v: number) => `${n(v)} ${v === 1 ? "job" : "jobs"}`;
export const LINK = "font-semibold text-gray-900 underline-offset-4 hover:underline dark:text-zinc-100";
export const MUTED = "text-sm text-gray-500 dark:text-zinc-400";
export const ROWS = "divide-y divide-gray-200 dark:divide-white/10";

export function Section({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <div className="border-b-2 border-gray-900 pb-3 dark:border-white">
        <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">{title}</h2>
        <p className={`mt-0.5 ${MUTED}`}>{note}</p>
      </div>
      {children}
    </section>
  );
}

// The first few of a list, and a button for the rest.
export function useShown<T>(all: T[], first: number) {
  const [open, setOpen] = useState(false);
  const more = !open && all.length > first && (
    <button
      onClick={() => setOpen(true)}
      className="mt-4 h-10 cursor-pointer border border-gray-900 px-4 text-sm font-semibold text-gray-900 transition-colors hover:bg-black hover:text-white dark:border-white/40 dark:text-zinc-100 dark:hover:bg-white dark:hover:text-black"
    >
      Show all {all.length}
    </button>
  );
  return [open ? all : all.slice(0, first), more] as const;
}

function Mark({ name, logo }: { name: string; logo?: string }) {
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
    <img src={logo} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 border border-gray-200 bg-white object-contain p-1 dark:border-white/15" />
  ) : (
    <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center bg-black text-sm font-bold text-white dark:bg-white dark:text-black">
      {name.charAt(0)}
    </span>
  );
}

export type Shown = { group: { companies: PayRow[]; top: TopJob[] }; currency: PayCurrency; hourly: boolean };

// Each row's middle half as a bar, all on one scale from zero, with a notch at the middle job.
export function PayBars({ rows, all = rows, currency, hourly }: { rows: (PayStat & { name: string; href?: string })[]; all?: PayStat[]; currency: PayCurrency; hourly: boolean }) {
  const max = Math.max(...all.map((r) => r.high));
  const at = (v: number) => `${(v / max) * 100}%`;
  return (
    <ul className={ROWS}>
      {rows.map((r) => (
        <li key={r.href ?? r.name} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[14rem_1fr_9rem_5rem]">
          <span className="min-w-0 text-[15px]">
            {r.href ? <Link href={r.href} prefetch={false} className={LINK}>{r.name}</Link> : <span className="font-semibold text-gray-900 dark:text-zinc-100">{r.name}</span>}
            <span className={`block text-xs ${MUTED}`}>{jobs(r.jobs)}</span>
          </span>
          <span aria-hidden className="relative order-last col-span-2 h-2 bg-gray-100 sm:order-none sm:col-span-1 dark:bg-white/10">
            <span className="absolute inset-y-0 bg-gray-400 dark:bg-zinc-500" style={{ left: at(r.low), width: at(r.high - r.low) }} />
            <span className="absolute -inset-y-1 w-[3px] -translate-x-1/2 bg-black dark:bg-white" style={{ left: at(r.mid) }} />
          </span>
          <span className={`hidden text-right tabular-nums sm:block ${MUTED}`}><Pay>{rangeText(r.low, r.high, currency, hourly)}</Pay></span>
          <span className="text-right font-bold tabular-nums text-gray-900 dark:text-zinc-100"><Pay>{payText(r.mid, currency, hourly)}</Pay></span>
        </li>
      ))}
    </ul>
  );
}

const ON = "bg-black text-white dark:bg-white dark:text-black";

export function CurrencyPicker({ currencies, value, onPick }: { currencies: PayCurrency[]; value: PayCurrency; onPick: (c: PayCurrency) => void }) {
  if (currencies.length < 2) return null;
  return (
    <div role="group" aria-label="Currency" className="flex shrink-0 self-start border border-gray-200 dark:border-white/15">
      {currencies.map((c) => (
        <button key={c} aria-pressed={c === value} onClick={() => onPick(c)} className={`h-10 cursor-pointer px-3 text-sm font-medium transition-colors ${c === value ? ON : "text-gray-600 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10"}`}>{c}</button>
      ))}
    </div>
  );
}

export function PayHeadline({ group, currency, hourly, note = "" }: { group: PayStat; currency: PayCurrency; hourly: boolean; note?: string }) {
  return (
    <div aria-live="polite" className="mt-6">
      <p className="text-4xl font-bold tabular-nums tracking-tight text-gray-900 sm:text-5xl dark:text-white">
        <Pay>{payText(group.mid, currency, hourly)}</Pay>
        <span className="ml-2 text-base font-medium tracking-normal text-gray-500 dark:text-zinc-400">{hourly ? "an hour" : "a year"}</span>
      </p>
      <p className={`mt-2 ${MUTED}`}>
        The middle of {jobs(group.jobs)}. Half of them pay <Pay>{rangeText(group.low, group.high, currency, hourly)}</Pay>.{note}
      </p>
    </div>
  );
}

export function Companies({ group, currency, hourly, logos }: Shown & { logos: Record<string, string> }) {
  const [rows, more] = useShown<PayRow>(group.companies, 10);
  return (
    <Section title="Companies that pay the most" note="By the middle job, for companies with 3 or more jobs that state their pay.">
      <ul className={ROWS}>
        {rows.map((c) => (
          <li key={c.slug} className="flex items-center gap-3.5 py-3">
            <Mark name={c.name} logo={logos[c.name]} />
            <span className="min-w-0 flex-1">
              <Link href={`/companies/${c.slug}#pay`} prefetch={false} className={`block truncate ${LINK}`}>{c.name}</Link>
              <span className={MUTED}>{jobs(c.jobs)}</span>
            </span>
            <span className="text-right tabular-nums">
              <span className="block font-bold text-gray-900 dark:text-zinc-100"><Pay>{payText(c.mid, currency, hourly)}</Pay></span>
              <span className={MUTED}><Pay>{rangeText(c.low, c.high, currency, hourly)}</Pay></span>
            </span>
          </li>
        ))}
      </ul>
      {more}
    </Section>
  );
}

export function TopJobs({ group, currency, hourly, logos }: Shown & { logos: Record<string, string> }) {
  return (
    <Section title="Highest-paying open jobs" note="The pay each post states.">
      <ul className={ROWS}>
        {group.top.map((j) => (
          <li key={j.slug} className="flex items-center gap-3.5 py-3">
            <Mark name={j.company} logo={logos[j.company]} />
            <span className="min-w-0 flex-1">
              <Link href={`/jobs/${j.slug}`} prefetch={false} className={`line-clamp-2 leading-snug ${LINK}`}>{j.title}</Link>
              <span className={`mt-0.5 block truncate ${MUTED}`}>{[j.company, j.location].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="shrink-0 text-right text-sm font-bold tabular-nums text-gray-900 sm:text-base dark:text-zinc-100"><Pay>{rangeText(j.min, j.max, currency, hourly)}</Pay></span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
