import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import EmailQuestions from "@/components/EmailQuestions";
import EmailTable from "@/components/EmailTable";
import HomeBackground from "@/components/HomeBackground";
import { countryName } from "@/lib/countries";
import PlanLine from "@/components/PlanLine";
import { EMAIL_PLANS } from "@/lib/email-plans";
import { emailsAccess } from "@/lib/email-subscriptions";
import { getHiringInboxes } from "@/lib/hiring-inboxes";
import { CHOICES_COOKIE, inboxOptions, inboxRows, inboxShapes, parseInboxFilters } from "@/lib/inbox-filters";
import { display } from "@/lib/landing-style";
import { visitorPlace } from "@/lib/visitor";

export const instant = false;

export const metadata: Metadata = {
  title: "Hiring Emails | Reblet",
  description: "Hiring emails by kind of job, country and industry, with each company's open jobs.",
  robots: { index: false, follow: false },
};

const H1 = `${display.className} -ml-[0.04em] whitespace-nowrap text-[min(11vw,46px)] font-semibold leading-none tracking-[-0.055em] text-gray-900 md:text-[56px] lg:text-[72px] dark:text-white`;
const PAGE = "mx-auto w-full max-w-2xl px-4 pb-16 pt-6 sm:px-6 md:pt-12 lg:max-w-6xl";
const day = (d: Date) => d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const n = (x: number) => x.toLocaleString("en-US");

export default async function HiringEmailsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, jar, head, { state, plan }] = await Promise.all([searchParams, cookies(), headers(), emailsAccess()]);
  if (state === "hidden") notFound();
  // Only for people with a plan, and the admin (who has none): everyone else gets the paywall, whatever address they came with.
  if (state !== "open") redirect("/pricing");
  const all = await getHiringInboxes();
  // The address first, then what they chose last time. Neither: a first visit, so ask.
  const filters = parseInboxFilters(params) ?? parseInboxFilters(Object.fromEntries(new URLSearchParams(jar.get(CHOICES_COOKIE)?.value ?? "")));

  const demo = plan?.subscriptionId === "demo";
  // Straight from paying.
  const welcome = params.welcome && (
    <p role="status" className="mb-6 border border-gray-900/15 px-4 py-3 text-base font-medium leading-snug text-gray-900 dark:border-white/20 dark:text-white">
      {demo ? "Your demo plan has started. Nothing was charged." : "Payment received. Every email is unlocked."}
    </p>
  );

  if (!filters)
    return (
      <main className="relative isolate min-h-screen overflow-x-clip bg-white dark:bg-black">
        <HomeBackground />
        <div className={PAGE}>
          {welcome}
          <EmailQuestions shapes={inboxShapes(all)} here={countryName(visitorPlace(head).country.toUpperCase())} />
        </div>
      </main>
    );
  return (
    <main className="black-main min-h-screen bg-white dark:bg-black">
      <div className={PAGE}>
        {welcome}
        <h1 className={H1}>Hiring emails</h1>
        <p className="mt-2 text-base leading-snug text-gray-600 md:mt-4 md:text-lg dark:text-zinc-300">
          {n(all.length)} emails at {n(new Set(all.map((i) => i.company)).size)} companies, with the jobs they have open now.
        </p>
        <EmailTable rows={inboxRows(all, filters)} filters={filters} options={inboxOptions(all, filters)} />
        {plan && <PlanLine text={`${EMAIL_PLANS.find((p) => p.id === plan.plan)?.name ?? "Everything"} plan. ${plan.endsAt ? `Ends on ${day(plan.endsAt)}` : `Renews on ${day(plan.paidUntil)}`}.`} pretend={demo} />}
      </div>
    </main>
  );
}
