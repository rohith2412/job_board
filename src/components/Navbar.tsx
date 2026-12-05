"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import NotificationBell from "@/components/NotificationBell";
import ProfileMenu from "@/components/ProfileMenu";
import { FEED_ENABLED } from "@/lib/features";

function NavbarContent() {
  const { data: session, status } = useSession();
  // Notifications are about the feed, so the job pages leave the bell out.
  const pathname = usePathname() ?? "";
  const onJobPages = pathname.startsWith("/jobs");
  // The feed pages run edge to edge, so the bar spans the full width to line up with their side columns.
  const fullWidth = /^\/(feed|notifications)(\/|$)/.test(pathname);

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 dark:bg-[#0f1113]/80 dark:border-zinc-800">
      <div className={`flex items-center justify-between px-6 py-3 ${fullWidth ? "w-full" : "mx-auto max-w-2xl"}`}>
        <Link href="/jobs" className="flex items-center gap-2.5">
          <img
            src="/favicon.png"
            alt="Reblet"
            className="w-8 h-8 rounded-lg"
          />
          <span className="text-lg font-bold text-gray-900 tracking-tight dark:text-white">
            Reblet
          </span>
        </Link>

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
