"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fmt, pct, type Analytics } from "./analytics";

// The author's numbers for one post, shown under it on the post page. Only the author sees this.
export default function PostInsights({ postId }: { postId: string }) {
  const [data, setData] = useState<Analytics | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/analytics?post=${postId}&days=90`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setData(d))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [postId]);

  const row = data?.posts[0];
  if (!row) return null;
  const stats = [
    { label: "Impressions", value: fmt(row.impressions) },
    { label: "Views", value: fmt(row.views) },
    { label: "Likes", value: fmt(row.likes) },
    { label: "Comments", value: fmt(row.comments) },
    { label: "Saves", value: fmt(row.saves) },
    { label: "Engagement", value: row.engagementRate === null ? "—" : pct(row.engagementRate) },
  ];

  return (
    <section aria-label="Post analytics" className="border-b border-gray-100 px-4 py-4 dark:border-zinc-800">
      <div className="rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 p-4 dark:border-zinc-800 dark:from-zinc-900 dark:to-zinc-900/40">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1d9bf0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3v18h18M7 15l4-4 3 3 6-6" /></svg>
            Post analytics
          </h2>
          <Link href="/feed/analytics" className="text-xs font-semibold text-[#1d9bf0] hover:underline">
            All analytics →
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-6">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-[11px] font-medium text-gray-500 dark:text-zinc-400">{s.label}</dt>
              <dd className="text-lg font-extrabold tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[11px] text-gray-400 dark:text-zinc-500">Only you can see this. Bots and your own views don&apos;t count.</p>
      </div>
    </section>
  );
}
