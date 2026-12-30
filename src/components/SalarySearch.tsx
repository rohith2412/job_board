"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { SignInForPay } from "@/components/Pay";
import RoleSalariesView from "@/components/RoleSalariesView";
import { jobs, MUTED } from "@/components/SalaryParts";
import type { NamedSlug, PaySearch, Salaries } from "@/lib/salary-text";
import { foldText, MAX_SEARCH, readSearch, wordTest } from "@/lib/salary-words";

// The search is kept in the address (?q=), so it can be shared, survives signing in, and Back undoes it. Read in the
// browser: the stored page is the same for everyone.
const CHANGED = "salary-search";
const subscribe = (changed: () => void) => {
  window.addEventListener("popstate", changed);
  window.addEventListener(CHANGED, changed);
  return () => {
    window.removeEventListener("popstate", changed);
    window.removeEventListener(CHANGED, changed);
  };
};
const searched = () => new URLSearchParams(window.location.search).get("q")?.trim().slice(0, MAX_SEARCH) ?? "";
const searchPath = (q: string) => (q ? `/salaries?q=${encodeURIComponent(q)}` : "/salaries");
const search = (q: string) => {
  window.history.pushState(null, "", searchPath(q));
  window.dispatchEvent(new Event(CHANGED));
};

// Signed out, the answer has no pay in it.
type Answer = Pick<PaySearch, "jobs" | "companies" | "place" | "hourly"> & Partial<Pick<PaySearch, "groups">> & { logos?: Record<string, string> };
const TEXT_BUTTON = "cursor-pointer text-sm font-semibold text-gray-900 underline underline-offset-4 dark:text-zinc-100";

function Results({ q }: { q: string }) {
  const { status } = useSession();
  const [answer, setAnswer] = useState<{ key: string; data: Answer | null } | null>(null);
  const [tries, setTries] = useState(0);
  const key = `${q}|${status}|${tries}`;
  useEffect(() => {
    if (status === "loading") return;
    const stop = new AbortController();
    fetch(`/api/salaries?q=${encodeURIComponent(q)}`, { signal: stop.signal })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((data) => {
        if (!stop.signal.aborted) setAnswer({ key, data });
      });
    return () => stop.abort();
  }, [q, status, key]);

  const data = answer?.key === key ? answer.data : undefined;
  return (
    <section aria-live="polite" className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="min-w-0 break-words text-xl font-bold text-gray-900 dark:text-zinc-100">Pay for “{q}”</h2>
        <button onClick={() => search("")} className={TEXT_BUTTON}>Clear search</button>
      </div>
      {data === undefined ? (
        <p className={`mt-3 ${MUTED}`}>Looking through the open jobs…</p>
      ) : data === null ? (
        <p className={`mt-3 ${MUTED}`}>
          The search didn&apos;t work. <button onClick={() => setTries(tries + 1)} className={TEXT_BUTTON}>Try again</button>
        </p>
      ) : data.jobs === 0 ? (
        <p className={`mt-3 ${MUTED}`}>No open job that states its pay fits this. Try fewer words, or just the job title.</p>
      ) : (
        <>
          <p className={`mt-1 ${MUTED}`}>
            {jobs(data.jobs)} at {data.companies.toLocaleString("en-US")} {data.companies === 1 ? "company" : "companies"}
            {data.place === "Remote" ? ", remote" : data.place ? ` in ${data.place}` : ""}.
          </p>
          {data.groups ? <RoleSalariesView key={q} groups={data.groups} logos={data.logos ?? {}} hourly={data.hourly} ad={false} /> : <SignInForPay className="mt-6" back={searchPath(q)} />}
        </>
      )}
    </section>
  );
}

// Finds any job title, company, place or level. Roles and companies with a page of their own are suggested while typing;
// anything else is looked up in the open jobs, and its pay takes the place of the page's own lists (`children`).
export default function SalarySearch({ find, children }: { find: Salaries["find"]; children: React.ReactNode }) {
  const router = useRouter();
  const q = useSyncExternalStore(subscribe, searched, () => "");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [shownFor, setShownFor] = useState("");
  // The box follows the address: a shared link, Back, or "Clear search".
  if (shownFor !== q) {
    setShownFor(q);
    setText(q);
  }
  const typed = text.trim();
  const { words, level } = readSearch(typed);
  const fits = wordTest(words);
  const first = foldText(typed);
  const hits = (rows: NamedSlug[], kind: string, href: (slug: string) => string) =>
    rows
      .filter((r) => fits(r.name))
      .sort((a, b) => Number(foldText(b.name).startsWith(first)) - Number(foldText(a.name).startsWith(first)))
      .slice(0, 5)
      .map((r) => ({ name: r.name, kind, href: href(r.slug) }));
  // A level or a place is for the full search to answer.
  const found = words.length && !level ? [...hits(find.roles, "Role", (s) => `/salaries/${s}`), ...hits(find.companies, "Company", (s) => `/companies/${s}#pay`)] : [];
  const run = () => {
    setOpen(false);
    if (typed && typed !== q) search(typed);
  };
  const row = "flex min-h-11 w-full items-center justify-between gap-4 px-4 py-2 text-left text-sm font-medium text-gray-900 hover:bg-gray-100 focus-visible:bg-gray-100 dark:text-zinc-100 dark:hover:bg-white/10 dark:focus-visible:bg-white/10";

  return (
    <>
      <search
        className="relative mt-6 block max-w-2xl"
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      >
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault();
            const exact = found.find((f) => foldText(f.name) === first);
            if (exact) router.push(exact.href);
            else run();
          }}
        >
          <input
            type="search"
            value={text}
            maxLength={MAX_SEARCH}
            onChange={(e) => {
              setText(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            aria-label="Search salaries by job title, company, city or level"
            placeholder="Job title, company, city or level"
            autoComplete="off"
            enterKeyHint="search"
            className="h-12 w-full min-w-0 border border-r-0 border-gray-900 bg-white px-4 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:ring-1 focus:ring-inset focus:ring-gray-900 dark:border-white/40 dark:bg-transparent dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:ring-white"
          />
          <button type="submit" className="h-12 shrink-0 cursor-pointer bg-black px-5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-zinc-300">
            Search
          </button>
        </form>
        {open && typed && typed !== q && (
          <ul className="absolute inset-x-0 top-full z-30 max-h-80 divide-y divide-gray-200 overflow-y-auto border border-t-0 border-gray-900 bg-white dark:divide-white/10 dark:border-white/40 dark:bg-[#121214]">
            {found.map((f) => (
              <li key={f.href}>
                <Link href={f.href} prefetch={false} className={row}>
                  <span className="min-w-0 truncate">{f.name}</span>
                  <span className="shrink-0 font-normal text-gray-500 dark:text-zinc-400">{f.kind}</span>
                </Link>
              </li>
            ))}
            <li>
              <button type="button" onClick={run} className={`cursor-pointer ${row}`}>
                <span className="min-w-0 truncate">Search all jobs for “{typed}”</span>
              </button>
            </li>
          </ul>
        )}
      </search>
      {q ? <Results q={q} /> : children}
    </>
  );
}
