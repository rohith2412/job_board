import Link from "next/link";
import EmailPlans, { UpdateCard } from "@/components/EmailPlans";
import { LIMITS } from "@/lib/apply-plans";
import type { ApplyAccess } from "@/lib/apply-subscriptions";
import { FRAME, display } from "@/lib/landing-style";

const ROWS = [
  ["Fills in the forms from your resume", "Unlimited", "Unlimited"],
  ["Sends them by itself", `${LIMITS.free.day} a day`, `Up to ${LIMITS.premium.month.toLocaleString("en-US")} a month`],
  ["Jobs it sends to", "The easiest forms", "The easiest first, then the rest"],
];

// Auto apply's box on /pricing, beside the hiring emails.
export default function ApplyPricing({ access: { tier, unpaid, plan, account }, pretend, chosen }: { access: ApplyAccess; pretend: boolean; chosen?: string }) {
  const premium = tier === "premium";
  return (
    <section id="auto-apply" aria-labelledby="auto-apply-title" className={`w-full max-w-[520px] bg-white px-4 py-7 text-center sm:px-9 sm:py-9 dark:bg-black ${FRAME}`}>
      <h2 id="auto-apply-title" className={`${display.className} text-balance text-[28px] font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 sm:text-[34px] dark:text-white`}>
        {unpaid ? "Your last payment didn't go through" : premium ? "Auto apply Premium is on" : "Apply to jobs while you do something else"}
      </h2>
      <p className="mt-3 text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">
        {unpaid ? "Update your card and Premium turns on again." : premium ? "You have this one." : plan ? "Your plan has ended. Pick one to turn Premium on again." : "Reblet fills in the forms from your resume and sends them."}
      </p>
      {unpaid ? (
        <UpdateCard what="apply" />
      ) : premium ? (
        <Link href="/auto-apply" className="mt-6 flex h-14 w-full items-center justify-center bg-gray-900 text-lg font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-300">See my plan</Link>
      ) : (
        <EmailPlans what="apply" pretend={pretend} signedIn={account !== null} chosen={chosen} />
      )}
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
      <p className="mt-4 text-left text-sm leading-snug text-gray-600 dark:text-zinc-400">Some jobs need an answer from you first, and some company sites don&apos;t allow it. Only applications the company confirms are counted.</p>
    </section>
  );
}
