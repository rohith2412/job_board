"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import RightRail from "./RightRail";
import { KEYS, RAW_KEYS, storage } from "@/lib/storage";
import { useRawStored, useStored } from "@/lib/storage/react";
import { FEED_MENU_EVENT, MESSAGES_READ_EVENT } from "./menu";

type NavItem = { href: string; label: string; icon: string; match: (path: string, tab: string | null) => boolean; badge?: number; newTab?: boolean };

const ICONS: Record<string, string> = {
  home: "M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1z",
  jobs: "M3 8h18v12H3zM8 8V5a1 1 0 011-1h6a1 1 0 011 1v3M3 13h18",
  bell: "M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0",
  messages: "M21 11.5a8.4 8.4 0 01-9 8.4 8.6 8.6 0 01-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 1121 11.5z",
  saved: "M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z",
  profile: "M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z",
  analytics: "M3 3v18h18M7 15l4-4 3 3 6-6",
  money: "M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6",
  plus: "M12 5v14M5 12h14",
  notes: "M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8zM14 3v5h5M9 13h6M9 17h4",
  community: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
};

function Icon({ name, size = 24, filled = false }: { name: string; size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={filled ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// A nav icon with an unread count on it.
function NavIcon({ item, filled }: { item: NavItem; filled: boolean }) {
  return (
    <span className="relative flex">
      <Icon name={item.icon} filled={filled} />
      {Boolean(item.badge) && (
        <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#1d9bf0] px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#09090b]">
          {item.badge! > 99 ? "99+" : item.badge}
        </span>
      )}
    </span>
  );
}

// One icon in the phone tab bar: a full-height tap area, with a small bar under the page you're on.
function TabLink({ item, active, children }: { item: NavItem; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={item.href}
      aria-label={item.badge ? `${item.label}, ${item.badge} unread` : item.label}
      aria-current={active ? "page" : undefined}
      className={`press relative flex h-14 items-center justify-center transition-colors ${active ? "text-gray-900 dark:text-white" : "text-gray-400 dark:text-zinc-500"}`}
    >
      {children}
      <span
        aria-hidden="true"
        className={`absolute bottom-1.5 h-1 w-1 rounded-full bg-current transition-opacity ${active ? "opacity-100" : "opacity-0"}`}
      />
    </Link>
  );
}

// Whether the wide left navigation is collapsed to icons, remembered on this device.
function writeNav(collapsed: boolean) {
  storage.setRaw(RAW_KEYS.navCollapsed, collapsed ? "1" : "0");
}

// The feed uses the device's own font, like Instagram on the web; the rest of the site keeps Anaheim.
const FEED_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

// X-style frame for the social pages: left navigation, the page in the middle, discovery on the right,
// and a bottom tab bar on phones.
export default function FeedShell({ children, guides }: { children: React.ReactNode; guides?: React.ReactNode }) {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const { data: session } = useSession();
  const userId = session?.user?.id;
  // Kept in storage, so the Profile link and the Messages badge are right from the first render.
  const meId = useStored(KEYS.feedMe)?.id ?? null;
  const unreadChats = useStored(KEYS.unreadMessages) ?? 0;
  // On wide screens the navigation shows labels unless collapsed; narrower screens always show icons only.
  const collapsed = useRawStored(RAW_KEYS.navCollapsed) === "1";
  const wide = (cls: string) => (collapsed ? "" : cls);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const open = () => setMenuOpen(true);
    window.addEventListener(FEED_MENU_EVENT, open);
    return () => window.removeEventListener(FEED_MENU_EVENT, open);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  // How many chats have unread messages; refreshed every 30 seconds, on focus, on page change and when a chat is read.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const load = () =>
      fetch("/api/messages?count=1", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => !cancelled && d && storage.set(KEYS.unreadMessages, d.unread))
        .catch(() => {});
    load();
    const id = window.setInterval(() => document.visibilityState === "visible" && load(), 30_000);
    window.addEventListener("focus", load);
    window.addEventListener(MESSAGES_READ_EVENT, load);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      window.removeEventListener("focus", load);
      window.removeEventListener(MESSAGES_READ_EVENT, load);
    };
  }, [userId, pathname]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetch("/api/feed/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then((d) => {
        if (cancelled || d === undefined) return;
        if (d?.user?.id) storage.set(KEYS.feedMe, { id: d.user.id });
        else storage.remove(KEYS.feedMe);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const items: NavItem[] = [
    { href: "/feed", label: "Home", icon: "home", match: (p, t) => p === "/feed" && t !== "saved" },
    { href: "/jobs", label: "Jobs", icon: "jobs", match: (p) => p.startsWith("/jobs") },
    { href: "/notifications", label: "Notifications", icon: "bell", match: (p) => p === "/notifications" },
    { href: "/feed/messages", label: "Messages", icon: "messages", match: (p) => p.startsWith("/feed/messages"), badge: unreadChats },
    { href: "/feed/communities", label: "Communities", icon: "community", match: (p) => p.startsWith("/feed/communities") || p.startsWith("/feed/c/") },
    // Notes is its own full-screen app, opened in a new tab.
    { href: "/notes", label: "Notes", icon: "notes", match: () => false, newTab: true },
    { href: "/feed?tab=saved", label: "Saved", icon: "saved", match: (p, t) => p === "/feed" && t === "saved" },
    { href: "/feed/analytics", label: "Analytics", icon: "analytics", match: (p) => p === "/feed/analytics" },
    { href: "/feed/monetization", label: "Monetization", icon: "money", match: (p) => p === "/feed/monetization" },
    { href: meId ? `/feed/u/${meId}` : "/profile", label: "Profile", icon: "profile", match: (p) => Boolean(meId) && p === `/feed/u/${meId}` },
  ];

  function compose() {
    if (pathname === "/feed") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("composer")?.focus();
    }
  }

  return (
    // The navigation sits under the logo, the page fills the space beside it, and the discovery rail hugs
    // the right edge, so collapsing the navigation hands its width to the page instead of leaving a gutter.
    <div className="flex w-full gap-6 px-0 sm:pl-4 sm:pr-6" style={{ fontFamily: FEED_FONT }}>
      {/* Left navigation (tablet and up) */}
      {/* The navigation is fixed to the window, so it never scrolls away when the site footer comes into view;
          this slot keeps its width in the row, and fixed with no left offset keeps it in this slot's place. */}
      <div className={`hidden w-12 shrink-0 transition-[width] duration-200 sm:block ${wide("xl:w-60")}`}>
      <nav
        aria-label="Feed"
        className={`fixed top-[var(--header-h)] z-30 flex h-[calc(100dvh-var(--header-h))] w-12 flex-col items-center gap-1 bg-white py-3 transition-[width] duration-200 dark:bg-[#09090b] ${wide("xl:w-60 xl:items-stretch")}`}
      >
        {/* The links scroll on their own when the screen is short, so Post and Collapse stay pinned at the bottom. */}
        <div className={`flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${wide("xl:items-stretch")}`}>
        {items.map((it) => {
          const active = it.match(pathname, tab);
          return (
            <Link
              key={it.label}
              href={it.href}
              {...(it.newTab ? { target: "_blank", rel: "noopener" } : {})}
              aria-current={active ? "page" : undefined}
              title={it.newTab ? `${it.label} (opens in a new tab)` : it.label}
              className={`flex items-center gap-4 rounded-full p-3 text-[17px] transition-colors ${
                active
                  ? "bg-gray-100 font-bold text-gray-900 dark:bg-white/10 dark:text-white"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              }`}
            >
              <NavIcon item={it} filled={active && !["jobs", "analytics", "money", "notes"].includes(it.icon)} />
              <span className={`hidden ${wide("xl:inline")}`}>{it.label}</span>
            </Link>
          );
        })}
        </div>

        <div className={`flex w-full shrink-0 flex-col items-center gap-2 pt-2 pb-2 ${wide("xl:items-stretch")}`}>
          <Link
            href="/feed"
            onClick={compose}
            className={`flex h-12 w-12 items-center justify-center rounded-full bg-gray-900 font-bold text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 ${wide("xl:w-full")}`}
            aria-label="New post"
          >
            <span className={`hidden ${wide("xl:inline")}`}>Post</span>
            <span className={wide("xl:hidden")}>
              <Icon name="plus" />
            </span>
          </Link>
          <button
            type="button"
            onClick={() => writeNav(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`hidden items-center gap-4 rounded-full p-3 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 cursor-pointer xl:flex dark:text-zinc-500 dark:hover:bg-white/[0.06] dark:hover:text-white`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="3" />
              <path d="M9 4v16" />
              <path d={collapsed ? "M13.5 10l2 2-2 2" : "M16 10l-2 2 2 2"} />
            </svg>
            <span className={`hidden ${wide("xl:inline")}`}>Collapse</span>
          </button>
        </div>
      </nav>
      </div>

      {/* Page */}
      {/* Chats fill exactly the screen under the header, so they skip the page's extra height and tab-bar padding. */}
      <div className={`w-full min-w-0 max-w-[1000px] flex-1 border-x border-gray-100 dark:border-zinc-800 sm:pb-0 ${pathname.startsWith("/feed/messages") ? "" : "min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom))]"}`}>{children}</div>

      {/* Discovery (desktop); chats use the full width instead */}
      <div className={`ml-auto hidden shrink-0 ${pathname.startsWith("/feed/messages") ? "" : "lg:block"}`}>
        <aside className="sticky top-[var(--header-h)] h-[calc(100vh-var(--header-h))] w-[340px] overflow-y-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <RightRail guides={guides} />
        </aside>
      </div>

      {/* Bottom tab bar (phones) */}
      <nav
        aria-label="Feed"
        data-tabbar
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gray-200/80 bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 dark:border-zinc-800 dark:bg-[#09090b]/85 sm:hidden"
      >
        {[items[0], items[1]].map((it) => (
          <TabLink key={it.label} item={it} active={it.match(pathname, tab)}>
            <Icon name={it.icon} filled={it.match(pathname, tab) && it.icon !== "jobs"} />
          </TabLink>
        ))}
        <Link href="/feed" onClick={compose} aria-label="New post" className="press flex h-14 items-center justify-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-900 text-white shadow-lg shadow-black/20 ring-4 ring-white/80 dark:bg-white dark:text-black dark:shadow-black/50 dark:ring-[#09090b]/80">
            <Icon name="plus" size={22} />
          </span>
        </Link>
        {/* The header already has the notifications bell, so the tab bar offers Messages. */}
        {[items.find((it) => it.icon === "messages")!, items[items.length - 1]].map((it) => (
          <TabLink key={it.label} item={it} active={it.match(pathname, tab)}>
            <NavIcon item={it} filled={it.match(pathname, tab)} />
          </TabLink>
        ))}
      </nav>

      {/* Navigation drawer (phones), opened from the menu button in the header */}
      <div className={`fixed inset-0 z-50 sm:hidden ${menuOpen ? "" : "pointer-events-none"}`} inert={!menuOpen}>
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
          className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${menuOpen ? "opacity-100" : "opacity-0"}`}
        />
        <nav
          aria-label="Menu"
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col rounded-r-3xl bg-white pt-[env(safe-area-inset-top)] pb-[max(12px,env(safe-area-inset-bottom))] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] dark:bg-[#09090b] dark:ring-1 dark:ring-white/10 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <span className="flex items-center gap-2.5 text-lg font-bold">
              {/* eslint-disable-next-line @next/next/no-img-element -- the app icon is a static file */}
              <img src="/favicon.png" alt="" className="h-8 w-8 rounded-lg" />
              Reblet
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="press -mr-1 flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer dark:text-zinc-400 dark:hover:bg-white/10"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="flex flex-1 flex-col gap-1 overflow-y-auto px-2">
            {items.map((it) => {
              const active = it.match(pathname, tab);
              return (
                <Link
                  key={it.label}
                  href={it.href}
                  {...(it.newTab ? { target: "_blank", rel: "noopener" } : {})}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-4 rounded-full px-4 py-3 text-[17px] transition-colors ${
                    active ? "bg-gray-100 font-bold text-gray-900 dark:bg-white/10 dark:text-white" : "text-gray-700 hover:bg-gray-100 dark:text-zinc-300 dark:hover:bg-white/[0.06]"
                  }`}
                >
                  <NavIcon item={it} filled={active && !["jobs", "analytics", "money", "notes"].includes(it.icon)} />
                  {it.label}
                </Link>
              );
            })}
          </div>
          <div className="px-4 pt-3">
            <Link
              href="/feed"
              onClick={() => {
                setMenuOpen(false);
                compose();
              }}
              className="flex h-12 w-full items-center justify-center rounded-full bg-gray-900 font-bold text-white dark:bg-white dark:text-black"
            >
              Post
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
