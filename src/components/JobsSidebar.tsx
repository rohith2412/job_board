"use client";

import { useState } from "react";
import { splitMulti, toggleMulti } from "@/lib/multi-filter";

// Searches offered under the search box: label shown, words searched. Each search matches job titles, so the words are
// chosen to catch the role's usual titles ("Software Engineer" also finds "Software Engineering").
const SUGGESTIONS = [
  { label: "Software Engineering", q: "Software Engineer" },
  { label: "Data", q: "Data" },
  { label: "Machine Learning", q: "Machine Learning" },
  { label: "Product Manager", q: "Product Manager" },
  { label: "Design", q: "Designer" },
  { label: "Hardware", q: "Hardware" },
  { label: "Mechanical", q: "Mechanical" },
  { label: "Sales", q: "Sales" },
  { label: "Marketing", q: "Marketing" },
  { label: "Finance", q: "Finance" },
];

// The jobs page's left column on wide screens: search, then each filter as its own section, picked with one click.

const POSTED = [
  { label: "Any time", days: null },
  { label: "24 hours", days: 1 },
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
  { label: "30 days", days: 30 },
] as const;

const chip = (on: boolean) =>
  `px-3 py-1.5 text-[13px] font-medium border transition-colors cursor-pointer ${
    on
      ? "bg-gray-900 border-gray-900 text-white dark:bg-white dark:border-white dark:text-black"
      : "border-gray-300 text-gray-600 hover:border-gray-500 hover:text-gray-900 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/30 dark:hover:text-zinc-100"
  }`;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-gray-200 px-5 py-4 dark:border-white/[0.06]">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gray-500 dark:text-zinc-500">{title}</h3>
        {hint && <span className="max-w-[60%] truncate text-[11px] text-gray-900 dark:text-zinc-100">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

export default function JobsSidebar({
  search,
  onSearch,
  totalJobs,
  activeCount,
  onReset,
  date,
  types,
  type,
  locations,
  location,
  companies,
  company,
  remote,
  update,
}: {
  search: string;
  onSearch: (v: string) => void;
  totalJobs: number;
  activeCount: number;
  onReset: () => void;
  date: number | null;
  types: string[];
  type: string | null;
  locations: string[];
  location: string | null;
  companies: string[];
  company: string | null;
  remote: boolean;
  update: (u: Record<string, string | null>) => void;
}) {
  const [companyQuery, setCompanyQuery] = useState("");
  // Level and Location take several choices at once.
  const levels = splitMulti(type);
  const places = splitMulti(location);
  const shownCompanies = companies.filter((c) => c.toLowerCase().includes(companyQuery.trim().toLowerCase()));

  return (
    <aside
      aria-label="Search and filters"
      className="hidden lg:block lg:sticky lg:top-[calc(var(--header-h)+20px)] w-72 shrink-0 bg-gray-50 dark:bg-white/[0.015] max-h-[calc(100vh-var(--header-h)-40px)] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-zinc-100">
            Filters
            {activeCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center bg-gray-900 px-1 text-[11px] font-bold text-white dark:bg-white dark:text-black">{activeCount}</span>}
          </h2>
          {(activeCount > 0 || search) && (
            <button onClick={onReset} className="text-xs font-medium text-gray-500 underline-offset-4 hover:text-gray-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer">
              Clear all
            </button>
          )}
        </div>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-500">
          <span className="font-semibold text-gray-900 dark:text-zinc-100">{totalJobs.toLocaleString("en-US")}</span> {totalJobs === 1 ? "job matches" : "jobs match"}
        </p>
      </div>

      <Section title="Search">
        <div className="relative">
          <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-500" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Title, skill or company"
            aria-label="Search jobs"
            className="h-10 w-full border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-800 placeholder-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-200 dark:placeholder-zinc-600 dark:focus:border-zinc-400 [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Suggested searches">
          {SUGGESTIONS.map((s) => {
            const on = search.trim().toLowerCase() === s.q.toLowerCase();
            return (
              <button key={s.label} onClick={() => onSearch(on ? "" : s.q)} className={chip(on)} aria-pressed={on}>
                {s.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Posted">
        <div className="grid grid-cols-2 gap-1.5">
          {POSTED.map((o) => (
            <button key={o.label} onClick={() => update({ date: o.days ? String(o.days) : null })} className={`${chip(date === o.days)} ${o.days === null ? "col-span-2" : ""}`} aria-pressed={date === o.days}>
              {o.label}
            </button>
          ))}
        </div>
      </Section>

      {types.length > 0 && (
        <Section title="Level">
          <div className="flex flex-wrap gap-1.5">
            {types.map((t) => (
              <button key={t} onClick={() => update({ type: toggleMulti(type, t) })} className={chip(levels.includes(t))} aria-pressed={levels.includes(t)}>
                {t}
              </button>
            ))}
          </div>
        </Section>
      )}

      {locations.length > 0 && (
        <Section title="Location">
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => update({ remote: remote ? null : "true" })} className={chip(remote)} aria-pressed={remote}>
              Remote
            </button>
            {locations.map((l) => (
              <button key={l} onClick={() => update({ location: toggleMulti(location, l) })} className={chip(places.includes(l))} aria-pressed={places.includes(l)}>
                {l}
              </button>
            ))}
          </div>
        </Section>
      )}

      {companies.length > 0 && (
        <Section title="Company" hint={company ?? undefined}>
          <input
            value={companyQuery}
            onChange={(e) => setCompanyQuery(e.target.value)}
            placeholder={`Find among ${companies.length} companies`}
            aria-label="Find a company"
            className="mb-1.5 h-9 w-full border border-gray-300 bg-white px-3 text-[13px] text-gray-800 placeholder-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/10 dark:bg-[#09090b] dark:text-zinc-200 dark:placeholder-zinc-600 dark:focus:border-zinc-400"
          />
          <ul className="max-h-52 overflow-y-auto">
            {shownCompanies.map((c) => (
              <li key={c}>
                <button
                  onClick={() => update({ company: company === c ? null : c })}
                  aria-pressed={company === c}
                  className={`flex w-full items-center justify-between px-2 py-1.5 text-left text-[13px] transition-colors cursor-pointer ${
                    company === c ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "text-gray-600 hover:bg-gray-200 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                  }`}
                >
                  <span className="truncate">{c}</span>
                  {company === c && <span aria-hidden>✓</span>}
                </button>
              </li>
            ))}
            {shownCompanies.length === 0 && <li className="px-2 py-1.5 text-[13px] text-gray-400 dark:text-zinc-600">No company by that name</li>}
          </ul>
        </Section>
      )}
    </aside>
  );
}
