"use client";

import { useEffect, useState } from "react";
import { ROLE_SUGGESTIONS } from "@/lib/job-roles";
import { joinMulti } from "@/lib/multi-filter";
import { rememberAsked } from "@/lib/jobs-start";

// "What are you looking for?", asked once on a first visit to /jobs. The answer becomes the visitor's filters, now and on
// later visits (a cookie, so no account is needed). Skipping, closing or Escape is an answer too: it isn't asked again.
// It waits a moment after the list shows, slides up from the bottom on phones and sits in the middle on wider screens.
// Crawlers never see it, so the page reads the same to search engines.

const LEVELS = [
  { label: "Internship", params: { type: "Internship" } },
  { label: "New grad & entry", params: { level: "Entry level" } },
  { label: "Experienced", params: { level: "Mid level|Senior|Manager & above" } },
  { label: "Any level", params: {} },
] as const;

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;

export default function AskField({ onPick }: { onPick: (query: string) => void }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [fields, setFields] = useState<string[]>([]);
  const [level, setLevel] = useState(LEVELS.length - 1);

  useEffect(() => {
    if (BOT.test(navigator.userAgent) || navigator.webdriver) return;
    const t = setTimeout(() => {
      setOpen(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    }, 900);
    return () => clearTimeout(t);
  }, []);

  const close = (query?: string) => {
    rememberAsked();
    setShown(false);
    setTimeout(() => setOpen(false), 200);
    if (query) onPick(query);
  };

  useEffect(() => {
    if (!open) return;
    // Escape closes the hiring emails' ad first when that's on top of this.
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open]") && close();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- close only writes a cookie and hides the box
  }, [open]);

  if (!open) return null;

  const toggle = (q: string) => setFields((f) => (f.includes(q) ? f.filter((x) => x !== q) : [...f, q]));
  const chosen = fields.length > 0 || level !== LEVELS.length - 1;
  const show = () => {
    const p = new URLSearchParams(LEVELS[level].params);
    const roles = joinMulti(fields);
    if (roles) p.set("roles", roles);
    close(p.toString());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-field-title"
      onClick={() => close()}
      className={`fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center ${shown ? "opacity-100" : "opacity-0"}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[92dvh] w-full max-w-md overflow-y-auto border border-gray-200 bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.35)] transition-transform duration-200 ease-out sm:w-[calc(100%-2rem)] dark:border-white/10 dark:bg-[#1a1a1d] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] ${
          shown ? "translate-y-0" : "translate-y-6"
        }`}
      >
        <button
          onClick={() => close()}
          aria-label="Close"
          className="absolute right-2 top-2 flex h-9 w-9 cursor-pointer items-center justify-center text-gray-400 transition-colors hover:text-gray-900 dark:text-zinc-500 dark:hover:text-zinc-100"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>

        <h2 id="ask-field-title" className="pr-8 text-xl font-bold text-gray-900 dark:text-zinc-100">
          What are you looking for?
        </h2>
        <p className="mt-1.5 text-sm text-gray-500 dark:text-zinc-400">Pick your fields and we&apos;ll open on those jobs, now and next time.</p>

        <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-zinc-500">Field</p>
        <div role="group" aria-label="Field" className="mt-2 grid grid-cols-2 gap-2">
          {ROLE_SUGGESTIONS.map((r) => {
            const on = fields.includes(r.q);
            return (
              <button
                key={r.q}
                onClick={() => toggle(r.q)}
                aria-pressed={on}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left leading-tight text-sm font-medium transition-colors ${
                  on
                    ? "bg-gray-900 text-white dark:bg-white dark:text-black"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-gray-900 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                }`}
              >
                <span>{r.label}</span>
                {on && (
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-zinc-500">Level</p>
        <div role="radiogroup" aria-label="Level" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LEVELS.map((l, i) => (
            <button
              key={l.label}
              role="radio"
              aria-checked={level === i}
              onClick={() => setLevel(i)}
              className={`h-11 cursor-pointer border px-2 text-xs font-medium transition-colors ${
                level === i
                  ? "border-gray-900 text-gray-900 dark:border-white dark:text-zinc-100"
                  : "border-gray-200 text-gray-600 hover:border-gray-400 dark:border-white/10 dark:text-zinc-400 dark:hover:border-white/30"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <button
          onClick={show}
          disabled={!chosen}
          className="mt-6 w-full cursor-pointer border border-gray-900 bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white dark:bg-white dark:text-black"
        >
          Show my jobs
        </button>
        <button
          onClick={() => close()}
          className="mt-2 w-full cursor-pointer px-4 py-2.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Skip, show me everything
        </button>
      </div>
    </div>
  );
}
