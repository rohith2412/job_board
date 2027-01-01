"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePlanAction } from "@/components/usePlanAction";
import { display } from "@/lib/landing-style";
import { PLAN_PAGES, type PlanKey } from "@/lib/plan-pages";

const BUTTON =
  "h-14 w-full cursor-pointer bg-gray-900 px-3 text-lg font-semibold text-white outline-none transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-300 dark:focus-visible:outline-white";
const PROBLEM = "mt-3 text-sm font-medium leading-snug text-red-700 dark:text-red-400";

// A renewal that failed: they have a plan and need another card.
export function UpdateCard({ what = "emails", children = "Update your card" }: { what?: PlanKey; children?: string }) {
  const { go, busy, problem } = usePlanAction(what);
  return (
    <div className="mt-6">
      <button type="button" disabled={busy} onClick={() => go("portal")} className={BUTTON}>
        {busy ? "One moment" : children}
      </button>
      {problem && <p role="alert" className={PROBLEM}>{problem}</p>}
    </div>
  );
}

// The paywall's plans and its one button, which goes to Stripe's payment page. `pretend`: the demo without a Stripe
// test key, where the button opens the list and nothing is charged. `chosen`: the plan they picked before signing in, so
// paying goes on by itself.
export default function EmailPlans({ pretend, signedIn, chosen, what = "emails" }: { pretend: boolean; signedIn: boolean; chosen?: string; what?: PlanKey }) {
  const { go, busy, problem } = usePlanAction(what);
  const { plans, button, demo, google } = PLAN_PAGES[what];
  const [picked, setPicked] = useState((plans.find((p) => p.id === chosen) ?? plans[0]).id);
  const plan = plans.find((p) => p.id === picked)!;
  // Against paying the monthly price for as long.
  const monthly = plans.find((p) => p.months === 1)!.price;
  const saving = (p: { price: number; months: number }) => monthly * p.months - p.price;
  const started = useRef(false);
  useEffect(() => {
    if (!signedIn || started.current || !plans.some((p) => p.id === chosen)) return;
    started.current = true;
    // Out of the address first, so coming back from Stripe doesn't send them there again.
    window.history.replaceState(null, "", "/pricing");
    go("checkout", { plan: chosen });
  });

  return (
    <>
      <fieldset className="mt-6 grid grid-cols-2 ring-1 ring-inset ring-gray-900/20 dark:ring-white/25">
        <legend className="sr-only">How often you pay</legend>
        {plans.toReversed().map((p) => (
          <label
            key={p.id}
            className="flex min-h-12 cursor-pointer flex-wrap items-center justify-center gap-x-2 px-2 py-1.5 text-base font-medium leading-tight text-gray-900 transition-colors hover:bg-gray-100 has-checked:bg-gray-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gray-900 dark:text-white dark:hover:bg-zinc-900 dark:has-checked:bg-white dark:has-checked:text-black dark:has-focus-visible:outline-white"
          >
            <input type="radio" name={`${what}-plan`} value={p.id} checked={picked === p.id} onChange={() => setPicked(p.id)} className="sr-only" />
            {p.name}
            {saving(p) > 0 && <span className="text-sm font-semibold">Save ${saving(p)}</span>}
          </label>
        ))}
      </fieldset>
      <p aria-live="polite" className="mt-5">
        <span className={`${display.className} block text-[52px] font-semibold leading-none tracking-tight tabular-nums text-gray-900 dark:text-white`}>${plan.price}</span>
        <span className="mt-1.5 block text-base leading-tight text-gray-600 dark:text-zinc-400">{plan.note}</span>
      </p>
      <button type="button" disabled={busy} onClick={() => go("checkout", { plan: picked })} className={`mt-5 ${BUTTON}`}>
        {busy ? "One moment" : button}
      </button>
      {problem && <p role="alert" className={PROBLEM}>{problem}</p>}
      <p className="mt-3 text-sm leading-snug text-gray-600 dark:text-zinc-400">
        ${plan.price} {plan.every} until you cancel.
        {pretend && <span className="block">{demo}</span>}
        {!signedIn && google && <span className="mt-1 block">You sign in with Google first.</span>}
        {!signedIn && !google && (
          <span className="mt-1 block">
            Already have a plan?{" "}
            <Link href="/login?callbackUrl=%2Femails" className="py-2 font-medium text-gray-900 underline underline-offset-4 dark:text-white">Sign in</Link>
          </span>
        )}
      </p>
    </>
  );
}
