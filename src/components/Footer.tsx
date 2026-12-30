"use client";

// A client component so its markup isn't repeated in every stored page; it's still in each page's HTML.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FEED_ENABLED } from "@/lib/features";

const LINK = "py-1.5 transition-colors hover:text-gray-800 dark:hover:text-white";

export default function Footer() {
  // The landing, sign-in and hiring email pages are pure black in dark mode, header and footer included.
  const pathname = usePathname();
  const onBlackPage = ["/", "/login", "/emails", "/pricing"].includes(pathname);
  return (
    <footer className={`border-t border-gray-100 bg-white pb-[env(safe-area-inset-bottom)] dark:border-zinc-800 ${onBlackPage ? "dark:bg-black" : "dark:bg-[#121214]"}`}>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
              {/* eslint-disable-next-line @next/next/no-img-element -- the app icon is a static file */}
              <img src="/favicon.png" alt="" className="h-6 w-6 rounded-md" />
              Reblet
            </Link>
            <p className="mt-1.5 text-xs text-gray-400 dark:text-zinc-500">
              Jobs and internships worldwide, from company career pages
            </p>
          </div>

          {/* Phones get an even grid of comfortable tap targets; wider screens keep one row. */}
          <nav className="grid grid-cols-3 gap-x-4 gap-y-1 text-sm text-gray-500 sm:flex sm:flex-wrap sm:gap-x-6 sm:gap-y-2 dark:text-zinc-400">
            <Link href="/jobs" className={LINK}>Jobs</Link>
            {FEED_ENABLED && <Link href="/feed" className={LINK}>Feed</Link>}
            <Link href="/companies" className={LINK}>Companies</Link>
            <Link href="/salaries" prefetch={false} className={LINK}>Salaries</Link>
            <Link href="/hiring-report" className={LINK}>Hiring report</Link>
            <Link href="/about" className={LINK}>About</Link>
            <Link href="/contact" className={LINK}>Contact</Link>
          </nav>
        </div>

        <nav aria-label="Browse jobs" className="mt-6 flex flex-wrap gap-x-5 text-sm text-gray-500 dark:text-zinc-400">
          <Link href="/jobs/internships" prefetch={false} className={LINK}>Internships</Link>
          <Link href="/jobs/new-grad" prefetch={false} className={LINK}>New grad jobs</Link>
          <Link href="/jobs/remote" prefetch={false} className={LINK}>Remote jobs</Link>
          <Link href="/jobs/roles" prefetch={false} className={LINK}>Jobs by role</Link>
          <Link href="/jobs/in" prefetch={false} className={LINK}>Jobs by place</Link>
        </nav>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
          <p className="text-xs text-gray-400 dark:text-zinc-500">
            &copy; 2026 Reblet. All rights reserved.
          </p>
          <nav className="flex flex-wrap gap-x-5 text-xs text-gray-400 dark:text-zinc-500">
            <Link href="/privacy" className="py-1.5 transition-colors hover:text-gray-600 dark:hover:text-zinc-300">Privacy Policy</Link>
            <Link href="/terms" className="py-1.5 transition-colors hover:text-gray-600 dark:hover:text-zinc-300">Terms of Service</Link>
            <a href="mailto:rayandteamsupport@gmail.com" className="py-1.5 transition-colors hover:text-gray-600 dark:hover:text-zinc-300">Support</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
