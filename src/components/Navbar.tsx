"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import ProfileMenu from "@/components/ProfileMenu";
import { FEED_ENABLED } from "@/lib/features";
import { FEED_MENU_EVENT } from "@/components/feed/menu";
import FeedSearch from "@/components/feed/FeedSearch";

function NavbarContent() {
  const { data: session, status } = useSession();
  // Notifications are about the feed, so the job pages leave the bell out.
  const pathname = usePathname() ?? "";
  const onJobPages = pathname.startsWith("/jobs") || pathname.startsWith("/tracker");
  // The job tracker is a wide sheet, so the bar spans its width.
  const onTracker = pathname.startsWith("/tracker");
  // The feed pages run edge to edge, so the bar spans the full width to line up with their side columns,
  // and on phones it holds the button that opens their navigation drawer.
  const onFeedPages = /^\/(feed|notifications)(\/|$)/.test(pathname);
  // A single job page lays out wider (role plus side panel), so the bar matches its width.
  const onJobPage = /^\/jobs\/(?!internships$|new-grad$|remote$)[^/]+$/.test(pathname);
  // The employer page (the pitch, and the dashboard once signed in) lays out wide too.
  const onRecruiterLanding = pathname === "/employers";
  // The sign-in page is the form itself, so the bar doesn't repeat its button.
  const onLoginPage = pathname.startsWith("/login");
  const onDatingPage = /^\/dating(\/|$)/.test(pathname);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/80 backdrop-blur-xl backdrop-saturate-150 dark:border-zinc-800 dark:bg-[#09090b]/80">
      <div className={`flex h-[calc(var(--header-h)-1px)] items-center justify-between px-4 sm:px-6 ${onFeedPages ? "w-full" : onTracker ? "mx-auto max-w-7xl" : onJobPage || onRecruiterLanding ? "mx-auto max-w-2xl lg:max-w-6xl" : "mx-auto max-w-2xl"}`}>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        {onFeedPages && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(FEED_MENU_EVENT))}
            aria-label="Open menu"
            className="press -ml-2 flex h-11 w-11 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 cursor-pointer sm:hidden dark:text-zinc-300 dark:hover:bg-white/10"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        {/* The logo is just the brand, not a link: tapping it doesn't leave the page. The dating chat has no
            other way back, so there it takes you to the feed. */}
        {(() => {
          const brand = (
            <>
              <img
                src="/favicon.png"
                alt="Reblet"
                className="w-8 h-8 rounded-lg shadow-sm shadow-black/10"
              />
              <span className="text-lg font-bold text-gray-900 tracking-tight dark:text-white">
                Reblet
              </span>
            </>
          );
          return onDatingPage ? (
            <Link href="/feed" className="flex select-none items-center gap-2.5 py-1 pr-1">
              {brand}
            </Link>
          ) : (
            <div className="flex select-none items-center gap-2.5 py-1 pr-1">{brand}</div>
          );
        })()}
        </div>

        {onFeedPages && (
          <div className="mx-6 hidden max-w-[440px] flex-1 sm:block">
            <FeedSearch />
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          {onJobPages && (
            <Link
              href={onTracker ? "/jobs" : "/tracker"}
              className="press hidden h-9 items-center gap-1.5 px-2 text-sm font-medium text-gray-700 transition-colors hover:text-gray-900 sm:inline-flex dark:text-zinc-300 dark:hover:text-white"
            >
              {onTracker ? "Browse jobs" : "Job tracker"}
            </Link>
          )}
          {onJobPages && (
            <Link
              href={onTracker ? "/jobs" : "/tracker"}
              aria-label={onTracker ? "Browse jobs" : "Job tracker"}
              title={onTracker ? "Browse jobs" : "Job tracker"}
              className="press flex h-9 w-9 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 sm:hidden dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {onTracker ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="7" width="18" height="13" rx="1" />
                  <path d="M8 7V4h8v3" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="1" />
                  <path d="M3 9h18M3 14.5h18M9 4v16" />
                </svg>
              )}
            </Link>
          )}
          {/* The job pages have no other way to the community, so a globe takes you to the feed. */}
          {FEED_ENABLED && onJobPages && (
            <Link
              href="/feed"
              aria-label="Go to the feed"
              title="Feed"
              className="press flex h-9 w-9 items-center justify-center rounded-full text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18" />
                <path d="M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z" />
              </svg>
            </Link>
          )}
          {status === "loading" ? (
            <div className="w-8 h-8 rounded-full bg-gray-100 animate-pulse dark:bg-white/10" />
          ) : session?.user ? (
            <>
            {FEED_ENABLED && !onJobPages && <NotificationBell />}
            <ProfileMenu user={session.user} />
            </>
          ) : onLoginPage ? null : (
            <Link
              // Back to this page after signing in.
              href={pathname && pathname !== "/" ? `/login?callbackUrl=${encodeURIComponent(pathname)}` : "/login"}
              className="press inline-flex h-9 items-center whitespace-nowrap rounded-full bg-gray-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-zinc-200"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default function Navbar() {
  return <NavbarContent />;
}
