"use client";

import { useState } from "react";
import EmailsListAd from "@/components/EmailsListAd";
import { SignInForPay } from "@/components/Pay";
import { Companies, CurrencyPicker, MUTED, PayBars, PayHeadline, Section, TopJobs, useShown, type Shown } from "@/components/SalaryParts";
import { PAY_CURRENCIES, PAY_LEVELS, type PayCurrency, type PayGroup, type PayLevel, type Salaries } from "@/lib/salary-text";

function Roles({ group, currency, hourly }: Shown & { group: PayGroup }) {
  const [rows, more] = useShown(group.roles, 12);
  return (
    <Section title="Pay by role" note="The middle job, and the range the middle half falls in. Open a role for its pay by level, place and company.">
      <PayBars rows={rows.map((r) => ({ ...r, href: `/salaries/${r.slug}` }))} all={group.roles} currency={currency} hourly={hourly} />
      {more}
    </Section>
  );
}

export default function SalariesView({ groups, logos }: { groups: Salaries["groups"]; logos: Record<string, string> }) {
  const currencies = PAY_CURRENCIES.filter((c) => groups[c]["All levels"]);
  const [currency, setCurrency] = useState<PayCurrency>(currencies[0] ?? "USD");
  const [picked, setLevel] = useState<PayLevel>("All levels");
  // Not every currency has every level.
  const level = groups[currency][picked] ? picked : "All levels";
  const group = groups[currency][level];
  if (!group) return <p className={`mt-8 ${MUTED}`}>No open job states its pay right now. Check back soon.</p>;

  const shown = { group, currency, hourly: level === "Internship" };
  const chip = "h-10 shrink-0 cursor-pointer whitespace-nowrap px-4 text-sm font-medium transition-colors";
  const on = "bg-black text-white dark:bg-white dark:text-black";
  const off = "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-white/10 dark:text-zinc-300 dark:hover:bg-white/15";

  return (
    <>
      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="group" aria-label="Level" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {PAY_LEVELS.filter((l) => groups[currency][l]).map((l) => (
            <button key={l} aria-pressed={l === level} onClick={() => setLevel(l)} className={`${chip} ${l === level ? on : off}`}>{l}</button>
          ))}
        </div>
        <CurrencyPicker currencies={currencies} value={currency} onPick={setCurrency} />
      </div>

      <PayHeadline {...shown} note={level === "All levels" ? " Internships are listed apart, by the hour." : ""} />
      <SignInForPay className="mt-6" />

      <div className="mt-6">
        <EmailsListAd />
      </div>

      {/* A new choice starts each list short again. */}
      {group.roles.length > 0 && <Roles key={`roles-${currency}-${level}`} {...shown} />}
      {group.companies.length > 0 && <Companies key={`companies-${currency}-${level}`} {...shown} logos={logos} />}
      <TopJobs {...shown} logos={logos} />
    </>
  );
}
