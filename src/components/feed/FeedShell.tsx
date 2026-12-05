"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import RightRail from "./RightRail";

type NavItem = { href: string; label: string; icon: string; match: (path: string, tab: string | null) => boolean };

const ICONS: Record<string, string> = {
  home: "M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z",
  jobs: "M3 8h18v12H3zM8 8V5a1 1 0 011-1h6a1 1 0 011 1v3M3 13h18",
  bell: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
  saved: "M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z",
  profile: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
  analytics: "M3 3v18h18M7 15l4-4 3 3 6-6",
  plus: "M12 5v14M5 12h14",
};

function Icon({ name, size = 24, filled = false }: { name: string; size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// The feed uses the device's own font, like Instagram on the web; the rest of the site keeps Anaheim.
const FEED_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// X-style frame for the social pages: left navigation, the page in the middle, discovery on the right,
// and a bottom tab bar on phones.
export default function FeedShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const { data: session } = useSession();
  const [meId, setMeId] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;
    fetch("/api/feed/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setMeId(d?.user?.id ?? null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  const items: NavItem[] = [
    { href: "/feed", label: "Home", icon: "home", match: (p, t) => p === "/feed" && t !== "saved" },
    { href: "/jobs", label: "Jobs", icon: "jobs", match: (p) => p.startsWith("/jobs") },
    { href: "/notifications", label: "Notifications", icon: "bell", match: (p) => p === "/notifications" },
    { href: "/feed?tab=saved", label: "Saved", icon: "saved", match: (p, t) => p === "/feed" && t === "saved" },
    { href: "/feed/analytics", label: "Analytics", icon: "analytics", match: (p) => p === "/feed/analytics" },
    { href: meId ? `/feed/u/${meId}` : "/profile", label: "Profile", icon: "profile", match: (p) => Boolean(meId) && p === `/feed/u/${meId}` },
  ];

  function compose() {
    if (pathname === "/feed") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("composer")?.focus();
    }
  }

  return (
    // The side columns share the leftover width equally, so the page stays centred while the navigation
    // hugs the left edge and the discovery rail hugs the right.
    <div className="flex w-full gap-6 px-0 sm:px-6" style={{ fontFamily: FEED_FONT }}>
      {/* Left navigation (tablet and up) */}
      <div className="hidden flex-1 justify-start sm:flex">
      <nav aria-label="Feed" className="sticky top-[57px] flex h-[calc(100vh-57px)] w-[72px] shrink-0 flex-col items-center gap-1 py-3 xl:w-60 xl:items-stretch">
        {items.map((it) => {
          const active = it.match(pathname, tab);
          return (
            <Link
              key={it.label}
              href={it.href}
              aria-current={active ? "page" : undefined}
              title={it.label}
              className={`flex items-center gap-4 rounded-full p-3 text-lg transition-colors hover:bg-gray-100 dark:hover:bg-white/10 xl:px-4 ${active ? "font-bold" : "text-gray-700 dark:text-zinc-300"}`}
            >
              <Icon name={it.icon} filled={active && it.icon !== "jobs" && it.icon !== "analytics"} />
              <span className="hidden xl:inline">{it.label}</span>
            </Link>
          );
        })}
        <Link
          href="/feed"
          onClick={compose}
          className="mt-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 font-bold text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 xl:w-full"
          aria-label="New post"
        >
          <span className="hidden xl:inline">Post</span>
          <span className="xl:hidden">
            <Icon name="plus" />
          </span>
        </Link>
      </nav>
      </div>

      {/* Page */}
      <div className="min-h-screen w-full min-w-0 max-w-[800px] border-x border-gray-100 pb-20 dark:border-zinc-800 sm:pb-0">{children}</div>

      {/* Discovery (desktop); on tablets the empty column keeps the page centred */}
      <div className="hidden flex-1 justify-end sm:flex">
        <aside className="sticky top-[57px] hidden h-[calc(100vh-57px)] w-[340px] shrink-0 overflow-y-auto py-3 [scrollbar-width:none] lg:block [&::-webkit-scrollbar]:hidden">
          <RightRail />
        </aside>
      </div>

      {/* Bottom tab bar (phones) */}
      <nav
        aria-label="Feed"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-[#0f1113]/95 sm:hidden"
      >
        {[items[0], items[1]].map((it) => (
          <Link key={it.label} href={it.href} aria-label={it.label} className={`flex justify-center py-3 ${it.match(pathname, tab) ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}`}>
            <Icon name={it.icon} filled={it.match(pathname, tab) && it.icon !== "jobs"} />
          </Link>
        ))}
        <Link href="/feed" onClick={compose} aria-label="New post" className="flex justify-center py-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-900 text-white shadow-lg dark:bg-white dark:text-black">
            <Icon name="plus" size={20} />
          </span>
        </Link>
        {[items[2], items[5]].map((it) => (
          <Link key={it.label} href={it.href} aria-label={it.label} className={`flex justify-center py-3 ${it.match(pathname, tab) ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}`}>
            <Icon name={it.icon} filled={it.match(pathname, tab)} />
          </Link>
        ))}
      </nav>
    </div>
  );
}
