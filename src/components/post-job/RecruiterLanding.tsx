"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";

// What recruiters see on /post-job before they sign in. Plain and short: what it is, how it works, one button.

const STEPS = [
  ["Add your company", "Name, logo, location and a line about what you do."],
  ["Post the role", "Title, location, pay and the description. Live as soon as you save."],
  ["Get applications", "People apply on Reblet with a resume and a note, and you read them in your dashboard. Or add your own apply link and we send them there."],
];

const FACTS = [
  ["Cost", "Free. No card needed."],
  ["Who sees it", "CS students and new grads looking for internships and entry-level roles."],
  ["Applying", "Candidates don't need a Reblet account to apply."],
  ["Changes", "Edit a role, or hide it when it's filled, any time."],
];

function StartButton() {
  return (
    <button
      type="button"
      onClick={() => signIn("google", { callbackUrl: "/post-job" })}
      className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border-2 border-black bg-green-400 px-6 text-base font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none sm:w-auto"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
        <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
      </span>
      Continue with Google
    </button>
  );
}

export default function RecruiterLanding() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#0f1113]">
      <div className="mx-auto max-w-2xl px-5 pb-20 pt-12 sm:px-6 sm:pt-20">
        <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">For employers</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-zinc-100">Post a job on Reblet</h1>
        <p className="mt-4 text-base leading-relaxed text-gray-600 sm:text-lg dark:text-zinc-400">
          Reach CS students and new grads who come here to find internships and their first engineering job. Posting is free.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <StartButton />
          <Link href="/jobs" className="text-center text-sm font-medium text-gray-500 underline-offset-4 hover:text-gray-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">
            See the job board first
          </Link>
        </div>

        <h2 className="mt-16 text-lg font-semibold text-gray-900 dark:text-zinc-100">How it works</h2>
        <ol className="mt-4 flex flex-col">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-4 border-t border-gray-100 py-5 dark:border-white/10">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-black bg-green-300 text-sm font-bold text-black">{i + 1}</span>
              <div className="min-w-0 pt-0.5">
                <h3 className="text-base font-semibold text-gray-900 dark:text-zinc-100">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-zinc-400">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-lg font-semibold text-gray-900 dark:text-zinc-100">Good to know</h2>
        <dl className="mt-4 overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
          {FACTS.map(([label, value]) => (
            <div key={label} className="grid gap-1 border-t border-gray-100 px-5 py-4 first:border-t-0 sm:grid-cols-[140px_1fr] sm:gap-4 dark:border-white/10">
              <dt className="text-sm font-medium text-gray-900 dark:text-zinc-100">{label}</dt>
              <dd className="text-sm text-gray-600 dark:text-zinc-400">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-12 flex flex-col gap-4 rounded-2xl bg-gray-50 p-6 sm:flex-row sm:items-center sm:justify-between dark:bg-white/[0.04]">
          <div>
            <p className="text-base font-semibold text-gray-900 dark:text-zinc-100">Ready to post?</p>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400">It takes a few minutes.</p>
          </div>
          <StartButton />
        </div>
      </div>
    </main>
  );
}
