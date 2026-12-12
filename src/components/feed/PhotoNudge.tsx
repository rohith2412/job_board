"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const DISMISS_KEY = "reblet:photo-nudge-dismissed";
const SNOOZE_MS = 7 * 86_400_000;

// A card at the top of the feed for signed-in people without a real profile photo (no photo, a built-in
// avatar or Google's letter avatar). It says why a photo helps and opens the profile editor. "Not now"
// hides it for a week on this device.
export default function PhotoNudge() {
  const [me, setMe] = useState<{ id: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/feed/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.user || d.user.realPhoto) return;
        const snoozedAt = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
        if (Date.now() - snoozedAt < SNOOZE_MS) return;
        setMe({ id: d.user.id });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!me) return null;

  function snooze() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
    setMe(null);
  }

  return (
    <div className="px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
        <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 dark:bg-white/10 dark:text-zinc-300">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-gray-900 text-white ring-2 ring-white dark:bg-white dark:text-black dark:ring-zinc-900">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Add a profile photo</p>
          <p className="text-sm text-gray-500 dark:text-zinc-400">Posts with a photo reach more people.</p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <Link
            href={`/feed/u/${me.id}?edit=1`}
            className="rounded-full bg-gray-900 px-4 py-2 text-center text-sm font-bold text-white transition-colors hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            Add photo
          </Link>
          <button onClick={snooze} className="rounded-full px-3 py-1.5 text-sm font-semibold text-gray-500 transition-colors hover:bg-gray-100 cursor-pointer dark:text-zinc-400 dark:hover:bg-white/10">
            Not now
          </button>
        </div>
      </div>
    </div>
  );
}
