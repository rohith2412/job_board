"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// A small notice in the bottom right that keeps cycling through the newest jobs: "Stripe posted a new role" with the
// title. Each shows for a few seconds, then the next slides in; the list is refreshed every 2 minutes so new drops
// join the rotation.

type Latest = { slug: string; title: string; company: string; logo: string; createdAt: string };

const SHOW_MS = 5_000;
const GAP_MS = 1_500;
const REFRESH_MS = 120_000;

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
  const [jobs, setJobs] = useState<Latest[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const hovering = useRef(false);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const res = await fetch("/api/jobs/latest");
        if (!res.ok || stopped) return;
        const data = (await res.json()) as { jobs: Latest[] };
        if (data.jobs.length) setJobs(data.jobs);
      } catch {
        // Offline or the server is busy: keep the list we have.
      }
    }
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, []);

  // Show one, hide it, move to the next, and go round again; a hovered notice stays until the pointer leaves.
  useEffect(() => {
    if (!jobs.length) return;
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      setVisible(true);
      timer = setTimeout(hide, SHOW_MS);
    };
    const hide = () => {
      if (hovering.current) {
        timer = setTimeout(hide, 1_000);
        return;
      }
      setVisible(false);
      timer = setTimeout(() => {
        setIndex((i) => i + 1);
        show();
      }, GAP_MS);
    };
    timer = setTimeout(show, 2_000);
    return () => clearTimeout(timer);
  }, [jobs.length]);

  const job = jobs.length ? jobs[index % jobs.length] : null;
  if (!job) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => (hovering.current = true)}
      onMouseLeave={() => (hovering.current = false)}
      className={`above-tabbar fixed bottom-4 right-4 z-50 w-[280px] max-w-[calc(100vw-32px)] transition-all duration-300 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <Link
        href={`/jobs/${job.slug}`}
        className="group flex items-center gap-2.5 border border-gray-200 bg-white px-3 py-2.5 shadow-[0_10px_28px_-12px_rgba(0,0,0,0.25)] dark:border-white/10 dark:bg-[#111214] dark:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.8)]"
      >
        <span className="relative h-7 w-7 shrink-0">
          {job.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={job.logo} alt="" className="h-7 w-7 border border-gray-200 bg-white object-contain p-0.5 dark:border-white/10" />
          ) : (
            <span className="flex h-7 w-7 items-center justify-center bg-gray-900 text-xs font-bold text-white dark:bg-white dark:text-black">{job.company.slice(0, 1)}</span>
          )}
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-white bg-green-400 dark:border-[#111214]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11px] text-gray-500 dark:text-zinc-400">
            <span className="font-semibold text-gray-900 dark:text-zinc-100">{job.company}</span> posted a new role · {ago(job.createdAt)}
          </span>
          <span className="block truncate text-[13px] font-medium text-gray-900 group-hover:underline underline-offset-2 dark:text-zinc-100">{job.title}</span>
        </span>
      </Link>
    </div>
  );
}
