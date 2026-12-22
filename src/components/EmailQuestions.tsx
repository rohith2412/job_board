"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { flagSrc } from "@/lib/countries";
import { FIELD_ORDER, NO_FILTERS, inboxQuery, rememberInboxFilters, type JobShape } from "@/lib/inbox-filters";
import { CELL, FRAME, display } from "@/lib/landing-style";
import { countryByName } from "@/lib/world-countries";

const FOCUS = "outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current";
const CHOICE = `flex h-full min-h-[60px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-gray-900 transition-colors hover:bg-gray-900 hover:text-white md:min-h-[80px] md:px-5 dark:text-white dark:hover:bg-white dark:hover:text-black ${FOCUS} ${CELL}`;
// How many countries get a cell of their own; the rest are in a menu under them.
const COUNTRIES_SHOWN = 11;
// The last choice fills what is left of its line, in two columns and in three.
const rest = (before: number) => `${before % 2 ? "" : "max-lg:col-span-2"} ${["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][before % 3]}`;
const flagOf = (name: string) => flagSrc({ "United States": "US", Canada: "CA" }[name] ?? countryByName(name)?.code ?? "");

function Choice({ name, count, flag, onPick }: { name: string; count: number; flag?: string; onPick: () => void }) {
  return (
    <button type="button" onClick={onPick} className={CHOICE}>
      <span className="flex min-w-0 items-center gap-2 md:gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static flags */}
        {flag && <img src={flag} alt="" width={24} height={18} className="h-[18px] w-6 shrink-0 max-[350px]:hidden object-cover ring-1 ring-gray-900/15 dark:ring-white/40" />}
        <span className="min-w-0 text-[15px] font-medium leading-tight md:text-lg">{name}</span>
      </span>
      <span className="shrink-0 text-sm tabular-nums opacity-70">
        {count}
        <span className="sr-only">{count === 1 ? " email" : " emails"}</span>
      </span>
    </button>
  );
}

// Asked once, the first time someone with a plan opens the hiring emails: which kind of job, then which country. The list opens with both chosen, and
// they can be changed there. `shapes` is what each email's company has open, so every choice shows how many it leaves.
export default function EmailQuestions({ shapes, here }: { shapes: JobShape[][]; here: string }) {
  const router = useRouter();
  const [opening, startOpening] = useTransition();
  const [intern, setIntern] = useState(false);
  // null: still on the first question. "" is any kind of job.
  const [field, setField] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const mine = useMemo(() => (intern ? shapes.map((s) => s.filter((j) => j[2])).filter((s) => s.length) : shapes), [shapes, intern]);
  const fields = FIELD_ORDER.map((f) => ({ ...f, count: mine.filter((s) => s.some((j) => j[0] === f.slug)).length })).filter((f) => f.count).sort((a, b) => b.count - a.count);
  const chosen = field ? mine.map((s) => s.filter((j) => j[0] === field)).filter((s) => s.length) : mine;
  const places = new Map<string, number>();
  for (const s of chosen) for (const c of new Set(s.map((j) => j[1]))) if (c) places.set(c, (places.get(c) ?? 0) + 1);
  // Where they are comes first, when there's an email there.
  const countries = [...places].map(([name, count]) => ({ name, count })).sort((a, b) => Number(b.name === here) - Number(a.name === here) || b.count - a.count || a.name.localeCompare(b.name));
  const more = countries.slice(COUNTRIES_SHOWN);

  function goTo(next: string | null) {
    setField(next);
    // The question changes in place, so it's read out, and a phone goes back up to it.
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    });
  }
  function open(kind: string, country: string, level = intern) {
    const f = { ...NO_FILTERS, field: kind, country, intern: level };
    rememberInboxFilters(f);
    startOpening(() => router.replace(`/emails?${inboxQuery(f)}`));
  }

  return (
    <div aria-busy={opening} className={`transition-opacity ${opening ? "pointer-events-none opacity-60" : ""}`}>
      <p className="text-sm text-gray-600 dark:text-zinc-400">Step {field === null ? 1 : 2} of 2</p>
      <h1 ref={heading} tabIndex={-1} className={`${display.className} mt-2 text-[34px] font-semibold leading-none tracking-[-0.045em] text-gray-900 outline-none md:text-[48px] dark:text-white`}>
        {field === null ? "What kind of job?" : "Which country?"}
      </h1>
      <p className="mt-2 text-base leading-snug text-gray-600 md:mt-3 md:text-lg dark:text-zinc-300">
        {field === null ? "You can change this later." : "The number is how many emails we have."}
      </p>

      {field === null ? (
        <>
          <div role="group" aria-label="Level" className={`mt-5 grid grid-cols-2 sm:max-w-sm md:mt-8 ${FRAME}`}>
            {[false, true].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={intern === v}
                onClick={() => setIntern(v)}
                className={`h-12 cursor-pointer text-base font-medium transition-colors ${FOCUS} ${intern === v ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "bg-white text-gray-900 hover:bg-gray-100 dark:bg-black dark:text-white dark:hover:bg-zinc-900"}`}
              >
                {v ? "Internships" : "All jobs"}
              </button>
            ))}
          </div>
          <ul className={`mt-3 grid grid-cols-2 md:mt-4 lg:grid-cols-3 ${FRAME}`}>
            {fields.map((f) => (
              <li key={f.slug}>
                <Choice name={f.name} count={f.count} onPick={() => goTo(f.slug)} />
              </li>
            ))}
            <li className={rest(fields.length)}>
              <Choice name="Anything" count={mine.length} onPick={() => goTo("")} />
            </li>
          </ul>
        </>
      ) : (
        <>
          <ul className={`mt-5 grid grid-cols-2 md:mt-8 lg:grid-cols-3 ${FRAME}`}>
            {countries.slice(0, COUNTRIES_SHOWN).map((c) => (
              <li key={c.name}>
                <Choice name={c.name} count={c.count} flag={flagOf(c.name)} onPick={() => open(field, c.name)} />
              </li>
            ))}
            <li className={rest(Math.min(countries.length, COUNTRIES_SHOWN))}>
              <Choice name="Anywhere" count={chosen.length} onPick={() => open(field, "")} />
            </li>
          </ul>
          {more.length > 0 && (
            <>
              <label htmlFor="more-countries" className="sr-only">More countries</label>
              <select id="more-countries" value="" onChange={(e) => open(field, e.target.value)} className={`mt-3 h-12 w-full cursor-pointer md:mt-4 md:h-14 bg-white px-4 text-base text-gray-900 sm:max-w-sm dark:bg-black dark:text-white ${FRAME} ${FOCUS}`}>
                <option value="" disabled>More countries</option>
                {[...more].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </>
          )}
        </>
      )}

      <div className="mt-4 flex gap-6 md:mt-6 text-base">
        {field !== null && (
          <button type="button" onClick={() => goTo(null)} className="cursor-pointer py-2 font-medium text-gray-900 underline underline-offset-4 dark:text-white">
            Back
          </button>
        )}
        <button type="button" onClick={() => open("", "", false)} className="cursor-pointer py-2 text-gray-600 underline underline-offset-4 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">
          Skip and show all emails
        </button>
      </div>
    </div>
  );
}
