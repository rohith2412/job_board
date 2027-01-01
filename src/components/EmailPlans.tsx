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
export function UpdateCard({ what = "emails", children = "Update your card", green }: { what?: PlanKey; children?: string; green?: boolean }) {
  const { go, busy, problem } = usePlanAction(what);
  return (
    <div className="mt-6">
      <button type="button" disabled={busy} onClick={() => go("portal")} className={green ? "h-14 w-full cursor-pointer bg-black px-3 text-lg font-semibold text-white outline-none transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:opacity-60" : BUTTON}>
        {busy ? "One moment" : children}
      </button>
      {problem && <p role="alert" className={PROBLEM}>{problem}</p>}
    </div>
  );
}

// What a plan costs, the switch between its two prices, and the button that goes to Stripe's payment page. `pretend`: the
// demo without a Stripe test key, where nothing is charged. `chosen`: the plan they picked before signing in, so paying
// goes on by itself. Drawn in the color of the text around it; `green` is the box that stays green in dark mode.
export default function EmailPlans({ pretend, signedIn, chosen, what = "emails", green }: { pretend: boolean; signedIn: boolean; chosen?: string; what?: PlanKey; green?: boolean }) {
  const { go, busy, problem } = usePlanAction(what);
  const { plans, button, demo, google } = PLAN_PAGES[what];
  const [picked, setPicked] = useState((plans.find((p) => p.id === chosen) ?? plans[0]).id);
  const plan = plans.find((p) => p.id === picked) ?? plans[0];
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
  const on = green ? "bg-black text-white" : "bg-gray-900 text-white dark:bg-white dark:text-black";

  return (
    <>
      <p aria-live="polite" className="mt-3 whitespace-nowrap">
        <span className={`${display.className} text-[64px] font-semibold leading-none tracking-[-0.06em] tabular-nums lg:text-[72px]`}>${plan.price}</span>
        <span className="ml-2 text-lg">{plan.months === 1 ? "a month" : plan.months === 12 ? "a year" : `for ${plan.months} months`}</span>
      </p>
      <div role="group" aria-label="How often you pay" className="mt-3 flex ring-1 ring-inset ring-current/25">
        {plans.toReversed().map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={plan.id === p.id}
            onClick={() => setPicked(p.id)}
            className={`min-h-11 flex-1 cursor-pointer whitespace-nowrap px-2 text-base font-medium outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${plan.id === p.id ? on : "hover:bg-current/10"}`}
          >
            {p.name}
            {saving(p) > 0 && <span className="opacity-75">, save ${saving(p)}</span>}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => go("checkout", { plan: plan.id })}
        className={`mt-2 h-14 w-full cursor-pointer px-3 text-lg font-semibold outline-none transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:cursor-not-allowed disabled:opacity-60 ${on}`}
      >
        {busy ? "One moment" : button}
      </button>
      {problem && <p role="alert" className={green ? "mt-3 text-sm font-semibold leading-snug" : PROBLEM}>{problem}</p>}
      <p className="mt-3 text-sm leading-snug opacity-75">
        ${plan.price} {plan.every} until you cancel. {pretend && demo}
        {!signedIn && google && " You sign in with Google first."}
      </p>
      {!signedIn && !google && (
        <p className="text-sm leading-snug">
          Already have a plan?{" "}
          <Link href="/login?callbackUrl=%2Femails" className="inline-block py-1 font-medium underline underline-offset-4">Sign in</Link>
        </p>
      )}
    </>
  );
}
