"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "next-auth/react";
import type { RecruiterStats } from "@/lib/data";
import { KEYS, type PostJobDraft } from "@/lib/storage";
import { useStoredState } from "@/lib/storage/react";

// What recruiters see on /employers before they sign in. They can start their listing right here and watch it
// take shape; the draft is kept in this browser and fills the post form once they've signed in.

const EMPTY_DRAFT: PostJobDraft = { company: "", title: "", location: "", salary: "", type: "Internship" };
const TYPES = ["Internship", "Full-time", "Contract", "Part-time"];

function GoogleMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function StartButton({ label = "Continue with Google", full = false }: { label?: string; full?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => signIn("google", { callbackUrl: "/employers" })}
      className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2.5 rounded-full border-2 border-black bg-green-400 px-6 text-base font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none ${full ? "w-full" : "w-full sm:w-auto"}`}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
        <GoogleMark />
      </span>
      {label}
    </button>
  );
}

const FIELD =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-3.5 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-gray-900 focus:outline-none dark:border-white/15 dark:bg-[#0f1113] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/60";

// The live listing: the same card a student sees in the job list, filled from what's typed.
function ListingBuilder() {
  const [draft, setDraft] = useStoredState(KEYS.postJobDraft, EMPTY_DRAFT);
  const set = (k: keyof PostJobDraft) => (e: React.ChangeEvent<HTMLInputElement>) => setDraft({ ...draft, [k]: e.target.value });
  const company = draft.company.trim() || "Your company";
  const title = draft.title.trim();
  const started = Boolean(draft.title || draft.company || draft.location || draft.salary);

  return (
    <div className="rounded-3xl border border-gray-200 bg-gray-50 p-2 dark:border-white/10 dark:bg-white/[0.03]">
      {/* Preview */}
      <div className="rounded-[20px] border border-gray-200 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:border-white/10 dark:bg-[#0f1113]">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">How students will see it</span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-400 dark:text-zinc-500">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
            Live preview
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white transition-all dark:bg-white dark:text-gray-900">
            {company.charAt(0).toUpperCase()}
          </span>
          <span className="truncate text-sm font-medium text-gray-500 dark:text-zinc-400">{company}</span>
          <span className="ml-auto shrink-0 text-xs text-gray-400 dark:text-zinc-500">Today</span>
        </div>
        <p className={`mt-3 text-lg font-bold leading-snug transition-colors ${title ? "text-gray-900 dark:text-zinc-100" : "text-gray-300 dark:text-zinc-600"}`}>
          {title || "Software Engineer Intern"}
        </p>
        <div className="mt-3 flex min-h-7 flex-wrap items-center gap-2">
          <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-white/10 dark:text-zinc-300">{draft.type}</span>
          {draft.location.trim() && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-white/10 dark:text-zinc-300">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {draft.location.trim()}
            </span>
          )}
          {draft.salary.trim() && <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800 dark:bg-green-500/15 dark:text-green-300">{draft.salary.trim()}</span>}
        </div>
        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/10">
          <span className="text-xs text-gray-400 dark:text-zinc-500">Apply on Reblet or your own site</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-black bg-green-400 px-4 py-1.5 text-xs font-semibold text-black shadow-[0_3px_0_0_#000]">
            Apply
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </span>
        </div>
      </div>

      {/* Fields */}
      <div className="grid gap-2.5 p-3 pt-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className="sr-only">Job title</span>
          <input value={draft.title} onChange={set("title")} placeholder="Job title" maxLength={120} className={FIELD} />
        </label>
        <label>
          <span className="sr-only">Company</span>
          <input value={draft.company} onChange={set("company")} placeholder="Company" maxLength={80} autoComplete="organization" className={FIELD} />
        </label>
        <label>
          <span className="sr-only">Location</span>
          <input value={draft.location} onChange={set("location")} placeholder="Location or Remote" maxLength={80} className={FIELD} />
        </label>
        <label className="sm:col-span-2">
          <span className="sr-only">Pay</span>
          <input value={draft.salary} onChange={set("salary")} placeholder="Pay, e.g. $45/hr or $120k–$150k" maxLength={60} className={FIELD} />
        </label>
        <div role="group" aria-label="Job type" className="grid h-11 grid-cols-4 sm:col-span-2 gap-0.5 rounded-xl border border-gray-200 bg-white p-0.5 dark:border-white/15 dark:bg-[#0f1113]">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={draft.type === t}
              onClick={() => setDraft({ ...draft, type: t })}
              className={`cursor-pointer truncate rounded-[10px] px-1 text-xs font-semibold transition-colors ${
                draft.type === t ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="mt-1 flex flex-col gap-2 sm:col-span-2">
          <StartButton label={started ? "Sign in to publish" : "Continue with Google"} full />
          <p className="text-center text-xs text-gray-400 dark:text-zinc-500">
            {started ? "Saved in this browser. It'll be filled in for you after you sign in." : "Type above to see your listing. Nothing is posted until you publish."}
          </p>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { title: "Add your company", body: "Name, logo, location and a line about what you do. Your logo then shows on every role you post." },
  { title: "Post the role", body: "Title, location, pay and the description. It goes live on the job board as soon as you save." },
  { title: "Review applicants", body: "Candidates apply on Reblet with a resume and a note, and they all land in your dashboard. Prefer your own system? Add your apply link instead." },
];

// Small pictures of each step, drawn with the same parts the real screens use.
function StepPicture({ step }: { step: number }) {
  const line = "h-2 rounded-full bg-gray-100 dark:bg-white/10";
  if (step === 0)
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-dashed border-gray-300 text-gray-400 dark:border-white/20 dark:text-zinc-500">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <div className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-900 dark:border-white/15 dark:text-zinc-100">Acme Robotics</div>
        </div>
        <div className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 dark:border-white/15 dark:text-zinc-400">Toronto, ON</div>
        <div className="flex flex-col gap-2 rounded-xl border border-gray-200 px-3 py-3 dark:border-white/15">
          <div className={`${line} w-full`} />
          <div className={`${line} w-2/3`} />
        </div>
      </div>
    );
  if (step === 1)
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-900 dark:border-white/15 dark:text-zinc-100">Embedded Software Intern</div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 dark:border-white/15 dark:text-zinc-400">Toronto, ON</div>
          <div className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-500 dark:border-white/15 dark:text-zinc-400">$32/hr</div>
        </div>
        <div className="flex items-center justify-center rounded-full border-2 border-black bg-green-300 py-2.5 text-sm font-semibold text-black shadow-[0_3px_0_0_#000]">Post Job</div>
      </div>
    );
  return (
    <ul className="flex flex-col divide-y divide-gray-100 dark:divide-white/10">
      {[
        ["Applicant", "resume.pdf", "with a note"],
        ["Applicant", "resume.pdf", ""],
        ["Applicant", "resume.docx", "with a note"],
      ].map(([name, file, note], i) => (
        <li key={i} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500 dark:bg-white/10 dark:text-zinc-400">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 dark:text-zinc-100">{name}</p>
            <p className="text-xs text-gray-400 dark:text-zinc-500">{[file, note].filter(Boolean).join(" · ")}</p>
          </div>
          <span className="text-xs font-medium text-gray-500 underline-offset-2 dark:text-zinc-400">View</span>
        </li>
      ))}
    </ul>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:gap-10">
      <ol className="flex flex-col gap-2">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              aria-expanded={active === i}
              className={`flex w-full cursor-pointer gap-4 rounded-2xl border p-4 text-left transition-colors sm:p-5 ${
                active === i ? "border-gray-900 bg-white dark:border-white/60 dark:bg-white/[0.04]" : "border-transparent hover:bg-gray-50 dark:hover:bg-white/[0.03]"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-black text-sm font-bold text-black transition-colors ${
                  active === i ? "bg-green-400" : "bg-white dark:bg-zinc-300"
                }`}
              >
                {i + 1}
              </span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-base font-semibold text-gray-900 dark:text-zinc-100">{s.title}</span>
                <span className={`grid transition-all duration-300 ${active === i ? "mt-1 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="overflow-hidden text-sm leading-relaxed text-gray-500 dark:text-zinc-400">{s.body}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="flex items-center rounded-3xl border border-gray-200 bg-gray-50 p-2 dark:border-white/10 dark:bg-white/[0.03]" aria-hidden="true">
        <div key={active} className="animate-fade-in w-full rounded-[20px] border border-gray-200 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#0f1113]">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">Step {active + 1}</p>
          <StepPicture step={active} />
        </div>
      </div>
    </div>
  );
}

const FAQ = [
  ["Does it cost anything?", "No. Posting is free and there's no card to enter. Post as many roles as you're hiring for."],
  ["Who will see my role?", "Reblet is where CS students and early-career engineers look for internships and new grad jobs in the US and Canada. Your role sits in the same job board they browse every day."],
  ["Can I use my own applicant tracking system?", "Yes. Add your apply link (Greenhouse, Lever, Ashby or your careers page) and the Apply button sends candidates there. Leave it empty to take applications on Reblet."],
  ["Do candidates need an account to apply?", "No. They can apply with their name, email, resume and a note. Signed-in members apply in one step."],
  ["Can I edit or take down a role?", "Any time, from your dashboard. Hide a role when it's filled and make it live again if you reopen it."],
];

export default function RecruiterLanding({ stats }: { stats: RecruiterStats }) {
  const fmt = (n: number) => n.toLocaleString("en-US");
  return (
    <main className="min-h-screen overflow-x-clip bg-white dark:bg-[#0f1113]">
      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1fr_460px] lg:gap-16 lg:pb-24 lg:pt-20">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">For employers</p>
          <h1 className="mt-3 text-[2.15rem] font-bold leading-[1.08] tracking-tight text-gray-900 sm:text-5xl dark:text-zinc-50">
            Hire your next intern or new grad on Reblet
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600 sm:text-lg dark:text-zinc-400">
            Students come here to find internships and their first engineering job. Post a role for free and it&apos;s in front of them in minutes.
          </p>

          {/* What every employer gets, all free */}
          <ul className="mt-7 grid max-w-xl gap-x-6 gap-y-2.5 text-[15px] text-gray-700 sm:grid-cols-2 dark:text-zinc-300">
            {[
              "Unlimited job posts, free",
              "Track applicants with stages and notes",
              "Views and Apply clicks for every role",
              "Apply on Reblet or on your own site",
              "Edit, hide or close a role any time",
              "A company page with all your roles",
            ].map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] shrink-0 text-green-600 dark:text-green-400">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                {f}
              </li>
            ))}
          </ul>

          <dl className="mt-8 grid max-w-lg grid-cols-3 divide-x divide-gray-200 rounded-2xl border border-gray-200 dark:divide-white/10 dark:border-white/10">
            {[
              [fmt(stats.roles), "live roles"],
              [fmt(stats.companies), "companies"],
              [fmt(stats.thisWeek), "added this week"],
            ].map(([n, label]) => (
              <div key={label} className="px-4 py-3.5 sm:px-5">
                <dt className="sr-only">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums tracking-tight text-gray-900 sm:text-[1.75rem] dark:text-zinc-100">{n}</dd>
                <dd className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">{label}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 hidden items-center gap-5 lg:flex">
            <StartButton />
            <Link href="/jobs" className="text-sm font-medium text-gray-500 underline-offset-4 hover:text-gray-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">
              See the job board
            </Link>
          </div>
        </div>

        <ListingBuilder />
      </section>

      {/* Companies already on the board */}
      {stats.logos.length >= 6 && (
        <section className="border-y border-gray-100 py-8 dark:border-white/10">
          <p className="px-5 text-center text-sm text-gray-500 dark:text-zinc-400">Your role sits next to openings from</p>
          <div className="group relative mt-5 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]">
            <ul className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
              {[...stats.logos, ...stats.logos].map((c, i) => (
                <li
                  key={`${c.name}-${i}`}
                  aria-hidden={i >= stats.logos.length}
                  className="mr-3 flex shrink-0 items-center gap-2.5 rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-4 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- company logos come from many hosts */}
                  <img src={c.logo} alt="" loading="lazy" className="h-7 w-7 rounded-full border border-gray-100 bg-white object-contain p-0.5 dark:border-white/10" />
                  <span className="whitespace-nowrap text-sm font-medium text-gray-700 dark:text-zinc-300">{c.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 lg:py-24">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">Three steps, a few minutes</h2>
        <p className="mt-2 text-base text-gray-500 dark:text-zinc-400">From signing in to your first applicant.</p>
        <div className="mt-8">
          <HowItWorks />
        </div>
      </section>

      {/* Questions */}
      <section className="mx-auto max-w-3xl px-5 pb-16 sm:px-6 lg:pb-24">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">Questions</h2>
        <div className="mt-6 divide-y divide-gray-200 border-y border-gray-200 dark:divide-white/10 dark:border-white/10">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-base font-semibold text-gray-900 [&::-webkit-details-marker]:hidden dark:text-zinc-100">
                {q}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition-transform duration-200 group-open:rotate-45 dark:border-white/15 dark:text-zinc-400">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p className="-mt-1 pb-5 pr-11 text-sm leading-relaxed text-gray-600 dark:text-zinc-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Last call */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-6">
        <div className="flex flex-col items-start gap-6 rounded-3xl border border-gray-200 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10 dark:border-white/10">
          <div>
            <p className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl dark:text-zinc-100">Post your first role</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Free, and live in minutes.</p>
          </div>
          <StartButton />
        </div>
      </section>
    </main>
  );
}
