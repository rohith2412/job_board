"use client";

import { useState, type ReactNode } from "react";

export const card = "rounded-2xl border border-gray-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60";
export const heading = "mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-zinc-500";
export const input = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100";
export const button = "cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black";
export const quiet = "text-xs text-gray-500 underline underline-offset-2 cursor-pointer disabled:opacity-50 dark:text-zinc-400";

// What was saved a moment ago, on this screen. `at` makes the row start over with the new value.
export type Fresh = { value: string; at: number };

// A saved secret: shown right after saving it (`fresh`), otherwise dots until the admin presses Show, which is when it's
// asked for. `children` are more buttons beside it.
export function SavedValue({ load, fresh, children }: { load: () => Promise<string>; fresh?: string; children?: ReactNode }) {
  const [value, setValue] = useState<string | null>(fresh ?? null);
  const [failed, setFailed] = useState(false);
  async function show() {
    setFailed(false);
    try {
      const text = await load();
      if (text) setValue(text);
      else setFailed(true);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="mt-1">
      <p className="break-all font-mono text-sm text-gray-600 dark:text-zinc-400">{value ?? <span aria-label="Hidden">••••••••••••</span>}</p>
      <div className="mt-1 flex gap-4">
        <button type="button" onClick={() => (value === null ? show() : setValue(null))} className={quiet}>{value === null ? "Show" : "Hide"}</button>
        {children}
      </div>
      {failed && <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">Couldn&apos;t read it. Try again, or save it again.</p>}
    </div>
  );
}
