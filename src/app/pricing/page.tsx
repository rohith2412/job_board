import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import ApplyPricing from "@/components/ApplyPricing";
import EmailPlans, { UpdateCard } from "@/components/EmailPlans";
import PaymentCheck from "@/components/PaymentCheck";
import { applyAccess } from "@/lib/apply-subscriptions";
import { emailsAccess, pretendPayments } from "@/lib/email-subscriptions";
import { getHiringInboxes } from "@/lib/hiring-inboxes";
import { CHOICES_COOKIE, NO_FILTERS, choiceLine, inboxPreview, parseInboxFilters, type InboxFilters } from "@/lib/inbox-filters";
import { FRAME, display } from "@/lib/landing-style";

export const instant = false;

export const metadata: Metadata = {
  title: "Pricing | Reblet",
  description: "Every hiring email, and applications sent for you.",
  robots: { index: false, follow: false },
};

const PERKS = ["Sorted by kind of job, industry and country", "The open jobs beside every email", "Company inboxes, and the contact named in a job post"];
const SEE = "mt-6 flex h-14 w-full items-center justify-center bg-gray-900 text-lg font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-300";
const BAR = "h-3.5 bg-gray-900/20 dark:bg-white/25";

// The list as it looks behind the paywall. Only the logos are real: the rest is plain bars, so there is nothing in the
// page's code to dig out.
async function LockedList() {
  const { logos } = inboxPreview(await getHiringInboxes(), NO_FILTERS);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden px-6 pt-6 max-md:hidden mask-[linear-gradient(to_bottom,#000,#000_35%,transparent_95%)]">
      <div className="mx-auto max-w-6xl border border-b-0 border-gray-900/15 blur-[1.5px] dark:border-white/20">
        {logos.map((src, i) => (
          <div key={i} className="flex h-[84px] items-center gap-6 border-b border-gray-900/15 px-5 dark:border-white/20">
            {/* eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts */}
            <img src={src} alt="" width={40} height={40} className="h-10 w-10 shrink-0 bg-white object-contain p-0.5" />
            <span className="flex-[5]"><span className={`block ${BAR}`} style={{ width: `${30 + ((i * 37) % 20)}%` }} /></span>
            <span className="flex-[3] space-y-2.5">
              <span className={`block ${BAR}`} style={{ width: `${60 + ((i * 29) % 35)}%` }} />
              <span className={`block ${BAR}`} style={{ width: `${45 + ((i * 41) % 35)}%` }} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const PITCH = "Write to the company instead of filling in another form.";
// How many fit what they chose on the list, if something does.
async function ChosenLine({ chosen }: { chosen: InboxFilters }) {
  return choiceLine(chosen, inboxPreview(await getHiringInboxes(), chosen).fits) || PITCH;
}

// Everything Reblet sells to job seekers: the hiring emails (/emails) and auto apply, side by side. While only the emails
// are on sale it's their paywall, one box over the locked list.
export default async function PricingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection(); // depends on who asks, so never part of a prerendered page
  const [params, jar, { state, plan, signedIn }, apply, pretend] = await Promise.all([searchParams, cookies(), emailsAccess(), applyAccess(), pretendPayments()]);
  const applySold = apply.onSale || apply.unpaid;
  if (state === "hidden" && !applySold) notFound();
  // They have it already, and there is nothing else to buy.
  if (state === "open" && !applySold) redirect("/emails");
  const open = state === "open";
  const unpaid = state === "unpaid";
  // Back from paying, not confirmed yet: no plans on the page, so nobody pays twice.
  const checking = !unpaid && !open && typeof params.checking === "string" && /^cs_\w+$/.test(params.checking) ? params.checking : "";
  const chosen = parseInboxFilters(Object.fromEntries(new URLSearchParams(jar.get(CHOICES_COOKIE)?.value ?? "")));
  // Both boxes, unless one isn't on sale or a payment is being confirmed.
  const both = state !== "hidden" && applySold && !checking;
  const Title = both ? "h2" : "h1";
  const emails = (
    <section aria-labelledby="paywall-title" className={both ? `w-full max-w-[520px] px-4 py-7 text-center sm:px-9 sm:py-9 ${FRAME}` : `w-full max-w-[480px] text-center md:bg-white md:px-9 md:py-9 md:shadow-[0_0_60px_10px_#fff] md:dark:bg-black md:dark:shadow-[0_0_60px_10px_#000] ${FRAME} max-md:ring-0`}>
      {!both && (
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="mx-auto text-gray-900 dark:text-white">
          <rect x="4" y="11" width="16" height="10" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      )}
      <Title id="paywall-title" className={`${display.className} text-balance font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 dark:text-white ${both ? "text-[28px] sm:text-[34px]" : "mt-3 text-[32px] sm:text-[42px]"}`}>
        {unpaid ? "Your last payment didn't go through" : checking ? "Confirming your payment" : open ? "Your hiring emails are open" : "Unlock every hiring email"}
      </Title>
      {!checking && (
        <p className="mt-3 text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">
          {unpaid ? "Update your card and the list opens again." : open ? "You have this one." : plan ? "Your plan has ended. Pick one to open the list again." : chosen ? <Suspense fallback={<span className="invisible">{PITCH}</span>}><ChosenLine chosen={chosen} /></Suspense> : PITCH}
        </p>
      )}
      {unpaid ? <UpdateCard /> : checking ? <PaymentCheck payment={checking} /> : open ? <Link href="/emails" className={SEE}>See the list</Link> : <EmailPlans pretend={pretend} signedIn={signedIn} chosen={typeof params.plan === "string" ? params.plan : undefined} />}
      <ul className="mt-5 space-y-2 border-t border-gray-900/15 pt-5 text-left text-base leading-snug text-gray-900 dark:border-white/20 dark:text-white">
        {PERKS.map((p) => (
          <li key={p} className="flex gap-3">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="mt-0.5 shrink-0">
              <path d="m4 12.5 5.5 5.5L20 7" />
            </svg>
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
  if (!applySold || checking)
    return (
      <main className="black-main relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center justify-center overflow-hidden bg-white px-4 py-8 max-md:items-start sm:px-6 dark:bg-black">
        {/* The list can take a moment. The box and its button never wait for it. */}
        <Suspense>
          <LockedList />
        </Suspense>
        {emails}
      </main>
    );
  const applyPlan = typeof params.apply === "string" ? params.apply : undefined;
  return (
    <main className="black-main min-h-[calc(100svh-var(--header-h))] bg-white px-4 py-8 sm:px-6 md:py-14 dark:bg-black">
      <h1 className={`${display.className} text-center text-[36px] font-semibold leading-none tracking-[-0.045em] text-gray-900 sm:text-[52px] dark:text-white`}>Pricing</h1>
      <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-center gap-6 md:mt-10 lg:flex-row lg:items-stretch">
        <ApplyPricing access={apply} pretend={pretend} chosen={applyPlan} />
        {both && emails}
      </div>
    </main>
  );
}
