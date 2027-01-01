import { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import HomeBackground from "@/components/HomeBackground";
import EmailPlans, { UpdateCard } from "@/components/EmailPlans";
import PaymentCheck from "@/components/PaymentCheck";
import PlanTabs, { type PlanTab } from "@/components/PlanTabs";
import PriceBox, { AllPicture, ApplyPicture, EmailsPicture } from "@/components/PriceBox";
import { LIMITS } from "@/lib/apply-plans";
import { applyAccess } from "@/lib/apply-subscriptions";
import { isBundle } from "@/lib/bundle-plans";
import { bundleOnSale } from "@/lib/bundle-subscriptions";
import { emailsAccess, pretendPayments } from "@/lib/email-subscriptions";
import { getHiringInboxes } from "@/lib/hiring-inboxes";
import { CHOICES_COOKIE, NO_FILTERS, choiceLine, inboxPreview, inboxRows, parseInboxFilters, type InboxFilters } from "@/lib/inbox-filters";
import { FRAME, display } from "@/lib/landing-style";

export const instant = false;

export const metadata: Metadata = {
  title: "Pricing | Reblet",
  description: "Every hiring email, and applications sent for you.",
  robots: { index: false, follow: false },
};

const SENDS = `Up to ${LIMITS.premium.month.toLocaleString("en-US")} applications a month`;
const EMAIL_ITEMS = ["Company inboxes, and the contact named in a job post", "The open jobs beside every email", "Sorted by kind of job, industry and country"];
const APPLY_ITEMS = [SENDS, "Forms filled in from your resume", "Easiest forms first, then the rest"];
const ALL_ITEMS = ["Every hiring email", SENDS, "One payment for both"];
const APPLY_NOTE = `Auto apply is free for ${LIMITS.free.day} applications a day. Some jobs need an answer from you first, and some company sites don't allow it. Only applications the company confirms are counted.`;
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

async function WithLogos({ picture: Picture }: { picture: (p: { logos: string[] }) => React.ReactNode }) {
  const rows = inboxRows(await getHiringInboxes(), NO_FILTERS);
  return <Picture logos={[...new Set(rows.flatMap((r) => r.logo || []))].slice(0, 18)} />;
}

const PITCH = "Write to the company instead of filling in another form.";
// How many fit what they chose on the list, if something does.
async function ChosenLine({ chosen }: { chosen: InboxFilters }) {
  return choiceLine(chosen, inboxPreview(await getHiringInboxes(), chosen).fits) || PITCH;
}

// Everything Reblet sells to job seekers, side by side: the hiring emails (/emails), auto apply, and both together. While
// only the emails are on sale it's their paywall, one box over the locked list.
export default async function PricingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection(); // depends on who asks, so never part of a prerendered page
  const [params, jar, { state, plan, signedIn }, apply, allSold, pretend] = await Promise.all([searchParams, cookies(), emailsAccess(), applyAccess(), bundleOnSale(), pretendPayments()]);
  const text = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const open = state === "open", unpaid = state === "unpaid", premium = apply.tier === "premium";
  const applySold = apply.onSale || apply.unpaid || premium;
  if (state === "hidden" && !applySold) notFound();
  // They have it already, and there is nothing else to buy.
  if (open && !apply.onSale && !apply.unpaid) redirect("/emails");

  // Back from paying, not confirmed yet: no plans on the page, so nobody pays twice.
  const payment = text(params.checking) ?? "", forAll = params.all === "checking";
  const checking = /^cs_\w+$/.test(payment) && (forAll ? !(open && premium) : !open && !unpaid) ? payment : "";

  if (!applySold || checking) {
    const chosen = parseInboxFilters(Object.fromEntries(new URLSearchParams(jar.get(CHOICES_COOKIE)?.value ?? "")));
    return (
      <main className="black-main relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center justify-center overflow-hidden bg-white px-4 py-8 max-md:items-start sm:px-6 dark:bg-black">
        {/* The list can take a moment. The box and its button never wait for it. */}
        <Suspense>
          <LockedList />
        </Suspense>
        <section aria-labelledby="paywall-title" className={`w-full max-w-[480px] text-center md:bg-white md:px-9 md:py-9 md:shadow-[0_0_60px_10px_#fff] md:dark:bg-black md:dark:shadow-[0_0_60px_10px_#000] ${FRAME} max-md:ring-0`}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="mx-auto text-gray-900 dark:text-white">
            <rect x="4" y="11" width="16" height="10" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          <h1 id="paywall-title" className={`${display.className} mt-3 text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 sm:text-[42px] dark:text-white`}>
            {checking ? "Confirming your payment" : unpaid ? "Your last payment didn't go through" : "Unlock every hiring email"}
          </h1>
          {!checking && (
            <p className="mt-3 text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">
              {unpaid ? "Update your card and the list opens again." : plan ? "Your plan has ended. Pick one to open the list again." : chosen ? <Suspense fallback={<span className="invisible">{PITCH}</span>}><ChosenLine chosen={chosen} /></Suspense> : PITCH}
            </p>
          )}
          {checking ? <PaymentCheck payment={checking} what={forAll ? "all" : "emails"} /> : unpaid ? <UpdateCard /> : <EmailPlans pretend={pretend} signedIn={signedIn} chosen={text(params.plan)} />}
          <ul className="mt-6 text-base leading-snug text-gray-900 dark:text-white">
            {(forAll ? ALL_ITEMS : EMAIL_ITEMS).map((p) => <li key={p} className="border-t border-gray-900/15 py-2.5 dark:border-white/20">{p}</li>)}
          </ul>
        </section>
      </main>
    );
  }

  const google = apply.account !== null;
  const all = open && premium && isBundle(plan?.plan) && isBundle(apply.plan?.plan);
  // A plan for only one of them, which the one for both takes the place of.
  const single = (open && plan && !isBundle(plan.plan)) || (premium && apply.plan && !isBundle(apply.plan.plan));
  const showAll = all || (allSold && !unpaid && !apply.unpaid);
  const PAID = "Your last payment didn't go through. Update your card to go on.";
  const HAVE = all ? "Part of your Everything plan." : "You have this one.";
  const picture = (Picture: typeof EmailsPicture | typeof AllPicture) => <Suspense><WithLogos picture={Picture} /></Suspense>;
  const tabs: PlanTab[] = [];
  if (state !== "hidden")
    tabs.push({ id: "emails", name: "Emails", box: (
      <PriceBox id="emails" title="Hiring emails" line={unpaid ? PAID : open ? HAVE : "Write to the people who hire."} items={EMAIL_ITEMS} picture={picture(EmailsPicture)}>{unpaid ? <UpdateCard /> : open ? <Link href="/emails" className={SEE}>See the list</Link> : <EmailPlans pretend={pretend} signedIn={signedIn} chosen={text(params.plan)} />}</PriceBox>
    ) });
  tabs.push({ id: "auto-apply", name: "Auto apply", box: (
      <PriceBox id="auto-apply" title="Auto apply" line={apply.unpaid ? PAID : premium ? HAVE : "Apply while you do something else."} items={APPLY_ITEMS} picture={picture(ApplyPicture)}>{apply.unpaid ? <UpdateCard what="apply" /> : premium ? <Link href="/auto-apply" className={SEE}>See my plan</Link> : <EmailPlans what="apply" pretend={pretend} signedIn={google} chosen={text(params.apply)} />}</PriceBox>
    ) });
  if (showAll)
    tabs.push({ id: "everything", name: "Everything", green: true, box: (
      <PriceBox id="everything" title="Everything" line={all ? "You have everything." : "Hiring emails and auto apply together."} items={single && !all ? [...ALL_ITEMS, "Your plan now stops, and the money left on it comes off your next bill"] : ALL_ITEMS} picture={picture(AllPicture)} green>{all ? <UpdateCard what="apply" green>Change card or cancel</UpdateCard> : <EmailPlans what="all" pretend={pretend} signedIn={google} chosen={text(params.all)} green />}</PriceBox>
    ) });
  // The one they came for: a plan picked before signing in, or the extension's link.
  const first = params.all ? "everything" : params.apply || params.show === "auto-apply" ? "auto-apply" : undefined;
  return (
    <main className="black-main relative isolate min-h-[calc(100svh-var(--header-h))] overflow-x-clip bg-white dark:bg-black">
      <HomeBackground />
      <div className="mx-auto max-w-lg px-4 pb-16 pt-6 sm:px-6 md:max-w-6xl md:pb-24 md:pt-8">
        <h1 className={`${display.className} -ml-[0.04em] text-[46px] font-semibold leading-[0.98] tracking-[-0.055em] text-gray-900 md:text-[60px] lg:text-[72px] dark:text-white`}>Skip the form</h1>
        <p className="mt-2 max-w-2xl text-pretty text-lg leading-snug text-gray-600 md:text-xl dark:text-zinc-300">Email the company yourself, let Reblet send your applications, or do both.</p>
        <PlanTabs tabs={tabs} first={first} />
        <p className="mt-5 max-w-3xl text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">{APPLY_NOTE}</p>
      </div>
    </main>
  );
}
