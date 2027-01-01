import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import EmailPlans, { UpdateCard } from "@/components/EmailPlans";
import PaymentCheck from "@/components/PaymentCheck";
import { LIMITS } from "@/lib/apply-plans";
import { applyAccess, applySummary } from "@/lib/apply-subscriptions";
import { pretendPayments } from "@/lib/email-subscriptions";
import { FRAME, display } from "@/lib/landing-style";

export const instant = false;

export const metadata: Metadata = {
  title: "Auto Apply | Reblet",
  description: "Reblet fills in and sends job applications for you.",
  robots: { index: false, follow: false },
};

const ROWS = [
  ["Fills in the forms from your resume", "Unlimited", "Unlimited"],
  ["Sends them by itself", `${LIMITS.free.day} a day`, `Up to ${LIMITS.premium.month.toLocaleString("en-US")} a month`],
  ["Jobs it sends to", "The easiest forms", "The easiest first, then the rest"],
];
const LINK = "font-medium text-gray-900 underline underline-offset-4 dark:text-white";

// Auto apply's page: the plans, or the plan they have. The extension's box on /jobs leads here.
export default async function AutoApplyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection(); // depends on who asks, so never part of a prerendered page
  const [params, access, pretend] = await Promise.all([searchParams, applyAccess(), pretendPayments()]);
  const { tier, unpaid, plan, onSale, account } = access;
  const premium = tier === "premium";
  const { left, monthLeft } = await applySummary(access);
  // Back from paying, not confirmed yet: no plans on the page, so nobody pays twice.
  const checking = !premium && !unpaid && typeof params.checking === "string" && /^cs_\w+$/.test(params.checking) ? params.checking : "";
  const date = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  return (
    <main className="black-main flex min-h-[calc(100svh-var(--header-h))] items-center justify-center bg-white px-4 py-8 max-md:items-start sm:px-6 dark:bg-black">
      <section aria-labelledby="auto-apply-title" className={`w-full max-w-[520px] text-center md:px-9 md:py-9 ${FRAME} max-md:ring-0`}>
        <h1 id="auto-apply-title" className={`${display.className} text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 sm:text-[42px] dark:text-white`}>
          {unpaid ? "Your last payment didn't go through" : checking ? "Confirming your payment" : premium ? "Premium is on" : "Apply to jobs while you do something else"}
        </h1>
        {!checking && (
          <p className="mt-3 text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">
            {unpaid
              ? "Update your card and Premium turns on again."
              : premium
                ? `${monthLeft?.toLocaleString("en-US")} left this month, ${left} today.${plan?.endsAt ? ` Premium stops on ${date(plan.endsAt)}.` : ""}`
                : plan
                  ? "Your plan has ended. Pick one to turn Premium on again."
                  : "Reblet fills in the forms from your resume and sends them."}
          </p>
        )}
        {unpaid ? (
          <UpdateCard what="apply" />
        ) : checking ? (
          <PaymentCheck payment={checking} what="apply" />
        ) : premium ? (
          <>
            <Link href="/jobs" className="mt-6 flex h-14 w-full items-center justify-center bg-gray-900 text-lg font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-300">
              Go to jobs
            </Link>
            {plan && <UpdateCard what="apply">Change card or cancel</UpdateCard>}
          </>
        ) : onSale ? (
          <EmailPlans what="apply" pretend={pretend} signedIn={account !== null} chosen={typeof params.plan === "string" ? params.plan : undefined} />
        ) : (
          <p className="mt-6 text-base text-gray-600 dark:text-zinc-300">Premium isn&apos;t on sale right now. <Link href="/jobs" className={LINK}>Go to jobs</Link></p>
        )}
        {!premium && !checking && (
          <table className="mt-6 w-full border-t border-gray-900/15 text-left text-sm leading-snug text-gray-900 dark:border-white/20 dark:text-white">
            <thead>
              <tr>
                <th className="py-2.5"><span className="sr-only">What you get</span></th>
                <th className="py-2.5 pl-3 font-semibold">Free</th>
                <th className="py-2.5 pl-3 font-semibold">Premium</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([what, free, paid]) => (
                <tr key={what} className="border-t border-gray-900/10 align-top dark:border-white/15">
                  <th scope="row" className="py-2.5 font-normal text-gray-600 dark:text-zinc-400">{what}</th>
                  <td className="w-[27%] py-2.5 pl-3">{free}</td>
                  <td className="w-[36%] py-2.5 pl-3">{paid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-4 text-left text-sm leading-snug text-gray-600 dark:text-zinc-400">Some jobs need an answer from you first, and some company sites don&apos;t allow it. Only applications the company confirms are counted.</p>
      </section>
    </main>
  );
}
