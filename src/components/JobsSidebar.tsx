"use client";

import { useState } from "react";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";
import { JOB_LEVELS } from "@/lib/job-levels";

// The jobs page's filters: a left column on wide screens, and the panel behind the Filters button on phones.

// Countries come with the most jobs first; the rest stay behind "All countries" so the list stays short.
const FIRST_COUNTRIES = 6;

const POSTED = [
  { label: "Any", days: null },
  { label: "24h", days: 1 },
  { label: "7d", days: 7 },
  { label: "14d", days: 14 },
  { label: "30d", days: 30 },
] as const;

export type FilterValues = {
  date: number | null;
  types: string[];
  type: string | null;
  level: string | null;
  locations: string[];
  location: string | null;
  remote: boolean;
  withPay: boolean;
  update: (u: Record<string, string | null>) => void;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-gray-200 py-4 first:border-t-0 first:pt-0 dark:border-white/10">
      <h3 className="mb-1.5 text-sm font-semibold text-gray-900 dark:text-zinc-100">{title}</h3>
      {children}
    </section>
  );
}

function Option({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onToggle}
      className={`group flex min-h-11 w-full cursor-pointer items-center gap-2.5 text-left text-sm transition-colors lg:min-h-8 ${
        on ? "font-semibold text-gray-900 dark:text-zinc-100" : "text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
          on ? "border-gray-900 bg-gray-900 text-white dark:border-white dark:bg-white dark:text-black" : "border-gray-400 group-hover:border-gray-900 dark:border-white/30 dark:group-hover:border-white"
        }`}
      >
        {on && (
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4">
            <path d="M4 12l6 6L20 6" />
          </svg>
        )}
      </span>
      {label}
    </button>
  );
}

export function FilterOptions({ date, types, type, level, locations, location, remote, withPay, update }: FilterValues) {
  const chosen = { type: splitMulti(type), level: splitMulti(level), location: splitMulti(location) };
  const [allCountries, setAllCountries] = useState(false);
  const listed = allCountries ? locations : locations.filter((l, i) => i < FIRST_COUNTRIES || chosen.location.includes(l));
  // A city or state picked in the location box comes first, so it can be taken off here too.
  const shown = [...chosen.location.filter((l) => !locations.includes(l) && !l.startsWith("^")), ...listed];
  return (
    <div>
      <Section title="Posted">
        <div className="mt-2 grid grid-cols-5 border border-gray-300 dark:border-white/15">
          {POSTED.map((o) => (
            <button
              key={o.label}
              type="button"
              onClick={() => update({ date: o.days ? String(o.days) : null })}
              aria-pressed={date === o.days}
              className={`h-11 cursor-pointer border-l border-gray-300 text-[13px] font-medium transition-colors first:border-l-0 lg:h-9 dark:border-white/15 ${
                date === o.days ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </Section>
      <Section title="Level">
        {JOB_LEVELS.map((l) => (
          <Option key={l} label={l} on={chosen.level.includes(l)} onToggle={() => update({ level: toggleMulti(level, l) })} />
        ))}
      </Section>
      {types.length > 0 && (
        <Section title="Job type">
          {types.map((t) => (
            <Option key={t} label={t} on={chosen.type.includes(t)} onToggle={() => update({ type: toggleMulti(type, t) })} />
          ))}
        </Section>
      )}
      <Section title="Location">
        <Option label="Remote" on={remote} onToggle={() => update({ remote: remote ? null : "true" })} />
        {shown.map((l) => (
          <Option key={l} label={l} on={chosen.location.includes(l)} onToggle={() => update({ location: toggleMulti(location, l) })} />
        ))}
        {locations.length > listed.length && (
          <button
            type="button"
            onClick={() => setAllCountries(true)}
            className="mt-1 min-h-11 cursor-pointer text-sm font-medium text-gray-900 underline underline-offset-4 lg:min-h-8 dark:text-zinc-100"
          >
            All {locations.length} countries
          </button>
        )}
      </Section>
      <Section title="Pay">
        <Option label="Salary listed" on={withPay} onToggle={() => update({ pay: withPay ? null : "1" })} />
      </Section>
    </div>
  );
}

export default function JobsSidebar({ activeCount, onReset, ...filters }: FilterValues & { activeCount: number; onReset: () => void }) {
  return (
    <aside
      aria-label="Filters"
      className="no-scrollbar sticky top-[calc(var(--header-h)+24px)] hidden max-h-[calc(100vh-var(--header-h)-48px)] w-60 shrink-0 overflow-y-auto lg:block"
    >
      <div className="mb-4 flex h-9 items-center justify-between border-b-2 border-gray-900 pb-3 dark:border-white">
        <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">Filters</h2>
        {activeCount > 0 && (
          <button onClick={onReset} className="cursor-pointer text-sm font-medium text-gray-500 underline underline-offset-4 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100">
            Clear {activeCount}
          </button>
        )}
      </div>
      <FilterOptions {...filters} />
    </aside>
  );
}
