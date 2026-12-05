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
  const onJobPages = pathname.startsWith("/jobs");
  // The feed pages run edge to edge, so the bar spans the full width to line up with their side columns,
  // and on phones it holds the button that opens their navigation drawer.
  const onFeedPages = /^\/(feed|notifications)(\/|$)/.test(pathname);

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 dark:bg-[#0f1113]/80 dark:border-zinc-800">
      <div className={`flex items-center justify-between px-6 py-3 ${onFeedPages ? "w-full" : "mx-auto max-w-2xl"}`}>
        <div className="flex items-center gap-2">
        {onFeedPages && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(FEED_MENU_EVENT))}
            aria-label="Open menu"
            className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 cursor-pointer sm:hidden dark:text-zinc-300 dark:hover:bg-white/10"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <Link href="/feed" className="flex items-center gap-2.5">
          <img
            src="/favicon.png"
            alt="Reblet"
            className="w-8 h-8 rounded-lg"
          />
          <span className="text-lg font-bold text-gray-900 tracking-tight dark:text-white">
            Reblet
          </span>
        </Link>
        </div>

        {onFeedPages && (
          <div className="mx-6 hidden max-w-[440px] flex-1 sm:block">
            <FeedSearch />
          </div>
        )}

        <div className="flex items-center gap-4">
          {status === "loading" ? (
            <div className="w-8 h-8 rounded-full bg-gray-100 animate-pulse dark:bg-white/10" />
          ) : session?.user ? (
            <>
            {FEED_ENABLED && !onJobPages && <NotificationBell />}
            <ProfileMenu user={session.user} />
            </>
          ) : (
            <Link
              href="/login"
              className="whitespace-nowrap text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors dark:text-zinc-400 dark:hover:text-white"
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
