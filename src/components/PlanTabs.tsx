"use client";

import { useState, type ReactNode } from "react";

export type PlanTab = { id: string; name: string; box: ReactNode; green?: boolean };

// The plans on /pricing: side by side on a wide screen. On a phone one at a time, with a tab for each, so a plan and its
// button fit on the screen.
export default function PlanTabs({ tabs, first }: { tabs: PlanTab[]; first?: string }) {
  const [picked, setPicked] = useState(first);
  const shown = (tabs.find((t) => t.id === picked) ?? tabs[0]).id;
  return (
    <div className="mt-6 ring-1 ring-gray-900/15 lg:mt-7 dark:ring-white/20">
      {tabs.length > 1 && (
        <div role="group" aria-label="Plans" className="flex border-b border-gray-900/15 bg-white lg:hidden dark:border-white/20 dark:bg-black">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={shown === t.id}
              onClick={() => setPicked(t.id)}
              className={`h-12 flex-1 cursor-pointer whitespace-nowrap px-1 text-base font-semibold outline-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current ${shown !== t.id ? "text-gray-600 dark:text-zinc-300" : t.green ? "bg-[#5dd79a] text-black" : "bg-gray-900 text-white dark:bg-white dark:text-black"}`}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}
      <div className={`grid gap-px bg-gray-900/15 dark:bg-white/20 ${tabs.length === 3 ? "lg:grid-cols-3" : tabs.length === 2 ? "lg:grid-cols-2" : ""}`}>
        {/* The tab already says the plan's name on a phone. */}
        {tabs.map((t) => (
          <div key={t.id} className={`grid min-w-0 ${tabs.length > 1 ? "max-lg:[&_h2]:sr-only" : ""} ${shown === t.id ? "" : "max-lg:hidden"}`}>{t.box}</div>
        ))}
      </div>
    </div>
  );
}
