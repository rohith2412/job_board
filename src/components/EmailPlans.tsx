"use client";

import { useState } from "react";
import { usePlanAction } from "@/components/usePlanAction";
import { EMAIL_PLANS } from "@/lib/email-plans";
import { display } from "@/lib/landing-style";

const BUTTON =
  "h-14 w-full cursor-pointer bg-gray-900 px-3 text-lg font-semibold text-white outline-none transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-300 dark:focus-visible:outline-white";
const PROBLEM = "mt-3 text-sm font-medium leading-snug text-red-700 dark:text-red-400";

// A renewal that failed: they have a plan and need another card.
export function UpdateCard() {
  const { go, busy, problem } = usePlanAction();
  return (
    <div className="mt-6">
      <button type="button" disabled={busy} onClick={() => go("portal")} className={BUTTON}>
        {busy ? "One moment" : "Update your card"}
      </button>
      {problem && <p role="alert" className={PROBLEM}>{problem}</p>}
    </div>
  );
}

// The paywall's plans and its one button, which goes to Stripe's payment page. `pretend`: the demo without a Stripe
// test key, where the button opens the list and nothing is charged.
export default function EmailPlans({ pretend }: { pretend: boolean }) {
  const { go, busy, problem } = usePlanAction();
  const [picked, setPicked] = useState(EMAIL_PLANS[0].id);
  const plan = EMAIL_PLANS.find((p) => p.id === picked)!;

  return (
    <>
      <fieldset className="mt-6 grid grid-cols-2 gap-3 text-left">
        <legend className="sr-only">Choose a plan</legend>
        {EMAIL_PLANS.map((p) => (
          <label
            key={p.id}
            className="relative cursor-pointer px-3 pb-3 pt-4 text-gray-900 ring-1 ring-inset ring-gray-900/20 transition-shadow hover:ring-gray-900/50 has-checked:ring-2 has-checked:ring-gray-900 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-current sm:px-4 sm:pb-4 sm:pt-5 dark:text-white dark:ring-white/25 dark:hover:ring-white/50 dark:has-checked:ring-white"
          >
            <input type="radio" name="plan" value={p.id} checked={picked === p.id} onChange={() => setPicked(p.id)} className="sr-only" />
            {p.best && <span className="absolute -top-2.5 left-3 bg-gray-900 px-2 py-0.5 text-xs font-semibold text-white sm:left-4 dark:bg-white dark:text-black">Best value</span>}
            <span className="block text-base font-medium leading-tight">{p.name}</span>
            <span className={`${display.className} mt-1 block text-[34px] font-semibold leading-none tracking-tight tabular-nums sm:text-[40px]`}>${p.price}</span>
            <span className="mt-1.5 block text-sm leading-tight text-gray-600 dark:text-zinc-400">{p.note}</span>
          </label>
        ))}
      </fieldset>
      <button type="button" disabled={busy} onClick={() => go("checkout", { plan: picked })} className={`mt-3 ${BUTTON}`}>
        {busy ? "One moment" : "Unlock"}
      </button>
      {problem && <p role="alert" className={PROBLEM}>{problem}</p>}
      <p className="mt-3 text-sm leading-snug text-gray-600 dark:text-zinc-400">
        ${plan.price} {plan.every} until you cancel.
        {pretend && <span className="block">Demo: the button opens the list, nothing is charged.</span>}
      </p>
    </>
  );
}
