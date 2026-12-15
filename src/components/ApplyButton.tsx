"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function ApplyButton({ slug }: { slug: string }) {
  const [applied, setApplied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/jobs/applied?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((data) => setApplied(data.applied))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className={`${APPLY} opacity-50`}>
        Apply on Reblet
      </div>
    );
  }

  if (applied) {
    return (
      <div className="mt-1 flex h-12 w-full cursor-default items-center justify-center gap-2 border-2 border-gray-200 bg-gray-50 text-base font-semibold text-gray-500 sm:h-14 dark:border-white/15 dark:bg-white/5 dark:text-zinc-400">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Applied
      </div>
    );
  }

  return (
    <Link
      href={`/jobs/${slug}/apply`}
      data-apply-btn
      className={APPLY}
    >
      Apply on Reblet
    </Link>
  );
}

// Matches the job page's Apply: white, a black edge and a hard shadow that presses in.
const APPLY =
  "mt-1 flex h-12 w-full items-center justify-center gap-2.5 border-2 border-black bg-white text-base font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none sm:h-14 dark:border-white dark:shadow-[0_4px_0_0_rgba(255,255,255,0.35)] dark:hover:shadow-[0_2px_0_0_rgba(255,255,255,0.35)]";
