"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import EmailsListAd from "@/components/EmailsListAd";
import { SignInForPay } from "@/components/Pay";
import { Companies, CurrencyPicker, jobs, MUTED, PayBars, PayHeadline, Section, TopJobs, useShown } from "@/components/SalaryParts";
import { PAY_CURRENCIES, payRank, payText, typedPay, type PayCurrency, type PayRow, type RolePay, type RoleSalaries } from "@/lib/salary-text";

const FIELD = "h-11 w-full border border-gray-300 bg-white px-3 text-base text-gray-900 outline-none focus:border-gray-900 dark:border-white/20 dark:bg-[#121214] dark:text-zinc-100 dark:focus:border-white";

// Where someone's own pay sits among the open jobs. Worked out here in the browser: what they type is never sent.
function CheckPay({ group, currency, hourly }: { group: RolePay; currency: PayCurrency; hourly: boolean }) {
  const signedIn = useSession().status === "authenticated";
  const [text, setText] = useState("");
  const [picked, setPicked] = useState("");
  const at = group.levels.find((l) => l.name === picked) ?? group;
  const pay = typedPay(text, hourly);
  const rank = pay === null ? null : payRank(at.marks, pay);
  // Its answer gives the middle away, so it waits for signing in like the figures do.
  if (!signedIn)
    return (
      <Section title="Check your pay" note="See how your pay, or an offer, compares with these jobs.">
        <SignInForPay className="mt-4" />
      </Section>
    );
  const gap = pay === null ? 0 : Math.round(((pay - at.mid) / at.mid) * 100);
  return (
    <Section title="Check your pay" note="See how your pay, or an offer, compares with these jobs. What you type stays on your device.">
      <div className="mt-4 grid gap-3 sm:max-w-xl sm:grid-cols-2">
        <label className="text-sm font-medium text-gray-900 dark:text-zinc-100">
          {hourly ? "Pay an hour" : "Pay a year"}, in {currency}
          <input value={text} onChange={(e) => setText(e.target.value)} inputMode="text" autoComplete="off" placeholder={payText(group.mid, currency, hourly)} className={`mt-1.5 ${FIELD}`} />
        </label>
        {group.levels.length > 0 && (
          <label className="text-sm font-medium text-gray-900 dark:text-zinc-100">
            Level
            <select value={at === group ? "" : picked} onChange={(e) => setPicked(e.target.value)} className={`mt-1.5 ${FIELD}`}>
              <option value="">All levels</option>
              {group.levels.map((l) => <option key={l.name}>{l.name}</option>)}
            </select>
          </label>
        )}
      </div>
      <div aria-live="polite" className="mt-4 text-base text-gray-900 dark:text-zinc-100">
        {rank !== null && pay !== null ? (
          <>
            <p>
              <strong>{payText(pay, currency, hourly)}</strong>{" "}
              {rank === 0 ? "is at or below the lowest" : rank === 100 ? "is more than every one" : <>is more than about <strong>{rank}%</strong></>} of {jobs(at.jobs)}
              {gap === 0 ? ", right at the middle." : `, and ${Math.abs(gap)}% ${gap > 0 ? "above" : "below"} the middle (${payText(at.mid, currency, hourly)}).`}
            </p>
            <div aria-hidden className="relative mt-3 h-2 bg-gray-100 sm:max-w-xl dark:bg-white/10">
              <span className="absolute inset-y-0 left-0 bg-black dark:bg-white" style={{ width: `${rank}%` }} />
            </div>
          </>
        ) : text.trim() ? (
          <p className={MUTED}>Type a number, like {hourly ? "45" : "120000 or 120K"}.</p>
        ) : null}
      </div>
    </Section>
  );
}

function Places({ rows: all, currency, hourly }: { rows: PayRow[]; currency: PayCurrency; hourly: boolean }) {
  const [rows, more] = useShown(all, 8);
  return (
    <Section title="Pay by place" note="Cities, states, provinces and countries with 5 or more of these jobs.">
      <PayBars rows={rows.map((r) => ({ ...r, href: `/jobs/in/${r.slug}` }))} all={all} currency={currency} hourly={hourly} />
      {more}
    </Section>
  );
}

export default function RoleSalariesView({ groups, logos, hourly, ad = true }: { groups: RoleSalaries["groups"]; logos: Record<string, string>; hourly: boolean; ad?: boolean }) {
  const currencies = PAY_CURRENCIES.filter((c) => groups[c]).sort((a, b) => groups[b]!.jobs - groups[a]!.jobs);
  const [currency, setCurrency] = useState<PayCurrency>(currencies[0] ?? "USD");
  const group = groups[currency];
  if (!group) return <p className={`mt-8 ${MUTED}`}>Too few open jobs in this role state their pay right now. Check back soon.</p>;
  const shown = { group, currency, hourly };
  return (
    <>
      <div className="mt-6 flex empty:hidden"><CurrencyPicker currencies={currencies} value={currency} onPick={setCurrency} /></div>
      <PayHeadline {...shown} />
      <SignInForPay className="mt-6" />
      {ad && <div className="mt-6"><EmailsListAd /></div>}
      {group.levels.length > 1 && (
        <Section title="Pay by level" note="How pay grows with seniority, read from job titles.">
          <PayBars rows={group.levels} currency={currency} hourly={hourly} />
        </Section>
      )}
      <CheckPay key={`check-${currency}`} {...shown} />
      {group.places.length > 1 && <Places key={`places-${currency}`} rows={group.places} currency={currency} hourly={hourly} />}
      {group.companies.length > 0 && <Companies key={`companies-${currency}`} {...shown} logos={logos} />}
      <TopJobs {...shown} logos={logos} />
    </>
  );
}
