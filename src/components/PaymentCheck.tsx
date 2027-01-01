"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLAN_PAGES, type PlanKey } from "@/lib/plan-pages";

const EVERY_MS = 3000, TRIES = 20;
const LINK = "cursor-pointer py-2 font-medium text-gray-900 underline underline-offset-4 dark:text-white";

// Back from paying, before Stripe has confirmed it: checks every few seconds and opens the list by itself.
export default function PaymentCheck({ payment, what = "emails" }: { payment: string; what?: PlanKey }) {
  const { api, page, paid, opens } = PLAN_PAGES[what];
  const router = useRouter();
  const [round, setRound] = useState(0);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>, over = false, tries = 0;
    async function check() {
      const open = await fetch(`${api}/return`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session_id: payment }) })
        .then((r) => r.json())
        .then((d) => d.open === true)
        .catch(() => false);
      if (over) return;
      if (open) router.replace(paid);
      else if (++tries < TRIES) timer = setTimeout(check, EVERY_MS);
      else setSlow(true);
    }
    check();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [payment, round, router, api, paid]);

  return (
    <div role="status" className="mt-6 border border-gray-900/15 px-4 py-4 text-left text-base leading-snug text-gray-900 dark:border-white/20 dark:text-white">
      {slow ? (
        <>
          <p>Your bank is taking longer than usual. Don&apos;t pay again: {opens} as soon as the payment is confirmed.</p>
          <p className="mt-2 flex gap-5">
            <button type="button" onClick={() => { setSlow(false); setRound((r) => r + 1); }} className={LINK}>Check again</button>
            <Link href={page} className={LINK}>I didn&apos;t pay</Link>
          </p>
        </>
      ) : (
        <p className="animate-pulse">This takes a few seconds. Then {opens} by itself.</p>
      )}
    </div>
  );
}
