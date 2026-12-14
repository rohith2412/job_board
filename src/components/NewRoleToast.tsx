"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// A small notice in the bottom right when a job drops: "Stripe just posted a new role" with the title. It shows the
// newest job a visitor hasn't been told about (posted in the last 3 days), then checks every 2 minutes for newer
// ones. Each job is announced once per browser.

type Latest = { slug: string; title: string; company: string; logo: string; createdAt: string };

const SEEN_KEY = "reblet:last-role-notice";
const FRESH_MS = 3 * 86_400_000;
const POLL_MS = 120_000;
const SHOW_MS = 9_000;

function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

export default function NewRoleToast() {
  const [job, setJob] = useState<Latest | null>(null);
  const [leaving, setLeaving] = useState(false);
  const hovering = useRef(false);

  const close = useCallback(() => {
    setLeaving(true);
    setTimeout(() => {
      setJob(null);
      setLeaving(false);
    }, 250);
  }, []);

  useEffect(() => {
    let stopped = false;
    async function check() {
      try {
        const res = await fetch("/api/jobs/latest");
        if (!res.ok || stopped) return;
        const { jobs } = (await res.json()) as { jobs: Latest[] };
        const newest = jobs[0];
        if (!newest) return;
        const at = new Date(newest.createdAt).getTime();
        const seen = Number(localStorage.getItem(SEEN_KEY) ?? 0);
        if (at <= seen || Date.now() - at > FRESH_MS) return;
        localStorage.setItem(SEEN_KEY, String(at));
        setLeaving(false);
        setJob(newest);
      } catch {
        // Offline or the server is busy: try again next time.
      }
    }
    const first = setTimeout(check, 2_500);
    const poll = setInterval(check, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(first);
      clearInterval(poll);
    };
  }, []);

  // Hide after a few seconds, unless the pointer is on it.
  useEffect(() => {
    if (!job) return;
    const t = setInterval(() => {
      if (!hovering.current) close();
    }, SHOW_MS);
    return () => clearInterval(t);
  }, [job, close]);

  if (!job) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
      className={`above-tabbar fixed bottom-4 right-4 left-4 z-50 sm:left-auto sm:w-[360px] transition-all duration-300 ${leaving ? "translate-y-3 opacity-0" : "animate-[toast-in_0.35s_ease-out]"}`}
    >
      <div className="relative flex gap-3 border border-gray-200 bg-white p-3.5 pr-9 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.25)] dark:border-white/10 dark:bg-[#111214] dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)]">
        <div className="relative h-10 w-10 shrink-0">
          {job.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={job.logo} alt="" className="h-10 w-10 border border-gray-200 bg-white object-contain p-1 dark:border-white/10" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center bg-gray-900 text-sm font-bold text-white dark:bg-white dark:text-black">{job.company.slice(0, 1)}</span>
          )}
          <span className="absolute -right-1 -top-1 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
            <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-green-400 dark:border-[#111214]" />
          </span>
        </div>
        <Link href={`/jobs/${job.slug}`} onClick={close} className="min-w-0 flex-1 group">
          <p className="text-[12px] text-gray-500 dark:text-zinc-400">
            <span className="font-semibold text-gray-900 dark:text-zinc-100">{job.company}</span> just posted a new role
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-gray-900 group-hover:underline underline-offset-2 dark:text-zinc-100">{job.title}</p>
          <p className="mt-1 text-[11px] text-gray-400 dark:text-zinc-500">
            {ago(job.createdAt)} · <span className="text-gray-700 dark:text-zinc-300">View role →</span>
          </p>
        </Link>
        <button
          onClick={close}
          aria-label="Dismiss"
          className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center text-gray-400 hover:text-gray-900 dark:text-zinc-500 dark:hover:text-zinc-100 cursor-pointer"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
