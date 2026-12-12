"use client";

import Link from "next/link";

// Sits under the site navbar on every feed page.
export default function FeedHeader({
  title,
  titleAs: Title = "h1",
  back,
  backHref = "/feed",
  action,
  children,
}: {
  title: string;
  titleAs?: "h1" | "p";
  back?: boolean;
  backHref?: string;
  // A button or link on the right of the title row.
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="sticky top-[var(--header-h)] z-30 border-b border-gray-100 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0f1113]/90">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          {back && (
            <Link href={backHref} aria-label={backHref === "/feed" ? "Back to feed" : "Back"} className="-ml-2 rounded-full p-1.5 text-gray-600 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/10">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </Link>
          )}
          <Title className="truncate text-lg font-bold">{title}</Title>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
