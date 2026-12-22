"use client";

import { usePlanAction } from "@/components/usePlanAction";

// Under the list: the plan they have, and the way to change the card or cancel.
export default function PlanLine({ text, pretend }: { text: string; pretend: boolean }) {
  const { go, busy, problem } = usePlanAction();
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600 dark:text-zinc-400">
      <span>{text}</span>
      <button type="button" disabled={busy} onClick={() => go("portal")} className="cursor-pointer py-2 text-gray-900 underline underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-60 dark:text-white">
        {pretend ? "End the demo plan" : "Change card or cancel"}
      </button>
      {problem && <span role="alert">{problem}</span>}
    </div>
  );
}
