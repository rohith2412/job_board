import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import EmailPlans, { UpdateCard } from "@/components/EmailPlans";
import { emailsAccess, pretendPayments } from "@/lib/email-subscriptions";
import { getHiringInboxes } from "@/lib/hiring-inboxes";
import { CHOICES_COOKIE, NO_FILTERS, choiceLine, inboxPreview, parseInboxFilters } from "@/lib/inbox-filters";
import { FRAME, display } from "@/lib/landing-style";

export const instant = false;

export const metadata: Metadata = {
  title: "Unlock Hiring Emails | Reblet",
  description: "Every hiring email, with each company's open jobs.",
  robots: { index: false, follow: false },
};

const PERKS = ["Every kind of job, every country", "Each company's open jobs beside its email", "Company inboxes, never a person's own address"];
const BAR = "h-3.5 bg-gray-900/20 dark:bg-white/25";

// The list as it looks behind the paywall. Only the logos are real: the rest is plain bars, so there is nothing in the
// page's code to dig out.
function LockedList({ logos }: { logos: string[] }) {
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

// The paywall for the hiring emails (/emails): one box over the locked list.
export default async function PricingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, jar, { state, plan }] = await Promise.all([searchParams, cookies(), emailsAccess()]);
  if (state === "hidden") notFound();
  // They have it already. (The admin sees the list without a plan, and may look at this page.)
  if (state === "open" && plan) redirect("/emails");
  const unpaid = state === "unpaid";
  const all = await getHiringInboxes();
  // How many fit what they chose on the list, if they chose anything and something does.
  const chosen = parseInboxFilters(Object.fromEntries(new URLSearchParams(jar.get(CHOICES_COOKIE)?.value ?? "")));
  const line = chosen && choiceLine(chosen, inboxPreview(all, chosen).fits);
  return (
    <main className="black-main relative isolate flex min-h-[calc(100svh-var(--header-h))] items-center justify-center overflow-hidden bg-white px-4 py-8 max-md:items-start sm:px-6 dark:bg-black">
      <LockedList logos={inboxPreview(all, NO_FILTERS).logos} />
      <section aria-labelledby="paywall-title" className={`w-full max-w-[480px] text-center md:bg-white md:px-9 md:py-9 md:shadow-[0_0_60px_10px_#fff] md:dark:bg-black md:dark:shadow-[0_0_60px_10px_#000] ${FRAME} max-md:ring-0`}>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true" className="mx-auto text-gray-900 dark:text-white">
          <rect x="4" y="11" width="16" height="10" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <h1 id="paywall-title" className={`${display.className} mt-3 text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 sm:text-[42px] dark:text-white`}>
          {unpaid ? "Your last payment didn't go through" : "Unlock every hiring email"}
        </h1>
        <p className="mt-3 text-pretty text-base leading-snug text-gray-600 dark:text-zinc-300">
          {unpaid ? "Update your card and the list opens again." : line || "Write to the company instead of filling in another form."}
        </p>
        {params.checking && !unpaid && (
          <p role="status" className="mt-5 border border-gray-900/15 px-4 py-3 text-left text-base leading-snug text-gray-900 dark:border-white/20 dark:text-white">
            We&apos;re still checking your payment. If you paid, don&apos;t pay again. Refresh this page in a few minutes and the list opens.
          </p>
        )}
        {unpaid ? <UpdateCard /> : <EmailPlans pretend={await pretendPayments()} />}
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
    </main>
  );
}
