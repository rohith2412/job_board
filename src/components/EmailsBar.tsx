"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adFits } from "@/lib/emails-ad";

// Pages that fill the screen to the pixel under the bar (the feed, the tracker), and the employers' own.
const NOT_ON = /^\/(feed|notifications|tracker|employers)(\/|$)/;

// The thin bar above the site's own, for the hiring emails. It scrolls away with the page, so the sticky bar below it
// keeps its place and height (--header-h). People with a plan go from /pricing straight to the list.
export default function EmailsBar() {
  const pathname = usePathname() ?? "";
  if (!adFits(pathname) || NOT_ON.test(pathname)) return null;
  return (
    <Link
      href="/pricing"
      prefetch={false}
      className="group flex h-10 items-center justify-center bg-black px-4 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:bg-white dark:text-black dark:hover:bg-zinc-200"
    >
      <span className="inline-flex items-center gap-1 underline underline-offset-4">
        Get HR emails directly
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </span>
    </Link>
  );
}
