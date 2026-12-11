"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { KEYS, storage } from "@/lib/storage";
import { useStored } from "@/lib/storage/react";

// Bell in the header with the unread count; refreshes every minute, on focus, and on each page change.
export default function NotificationBell() {
  const pathname = usePathname();
  // Stored, so the badge shows with the header instead of popping in after a request.
  const unread = useStored(KEYS.unreadNotifications) ?? 0;

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch("/api/notifications?count=1", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => !cancelled && d && storage.set(KEYS.unreadNotifications, d.unread))
        .catch(() => {});
    load();
    const id = window.setInterval(load, 60_000);
    window.addEventListener("focus", load);
    window.addEventListener("rb-notifications-read", load);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      window.removeEventListener("focus", load);
      window.removeEventListener("rb-notifications-read", load);
    };
  }, [pathname]);

  return (
    <Link
      href="/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="press relative flex h-10 w-10 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/10"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" />
      </svg>
      {unread > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#0f1113]">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
