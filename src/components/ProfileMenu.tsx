"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { resolveImage } from "@/lib/avatars";
import ThemePicker from "@/components/ThemePicker";
import FeaturedProfileLink from "@/components/FeaturedProfileLink";
import MenuRow from "@/components/MenuRow";
import { FEED_ENABLED } from "@/lib/features";
import DefaultAvatar from "@/components/DefaultAvatar";
import { KEYS, storage } from "@/lib/storage";

const REGION_LABELS: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  CH: "Switzerland",
  GB: "United Kingdom",
  DE: "Germany",
  FR: "France",
  AU: "Australia",
  IN: "India",
  OTHER: "Other",
};

const QUICK_LINKS = [
  { href: "/jobs", label: "Browse jobs", icon: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" /></> },
  { href: "/employers", label: "Post a job", icon: <><path d="M12 5v14" /><path d="M5 12h14" /></> },
  { href: "/companies", label: "View companies", icon: <><path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" /></> },
];

type User = { name?: string | null; email?: string | null; image?: string | null };

function Avatar({ user, size }: { user: User; size: string }) {
  return user.image ? (
    <img src={resolveImage(user.image)} alt="" className={`${size} shrink-0 rounded-full object-cover`} referrerPolicy="no-referrer" />
  ) : (
    <DefaultAvatar className={size} />
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">{children}</h2>;
}

// The avatar in the navbar: opens a menu with the account summary, shortcuts and settings.
export default function ProfileMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState("");
  const loaded = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Close when navigating to another page.
  const [openedAt, setOpenedAt] = useState(pathname);
  if (open && openedAt !== pathname) {
    setOpen(false);
    setOpenedAt(pathname);
  }

  useEffect(() => {
    if (!open) return;
    function onPointer(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    const next = !open;
    setOpen(next);
    setOpenedAt(pathname);
    if (next && !loaded.current) {
      loaded.current = true;
      fetch("/api/user/region", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setRegion(d.region || ""))
        .catch(() => {});
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open your account menu"
        className={`block rounded-full transition-all cursor-pointer ${open ? "ring-2 ring-gray-300 dark:ring-white/30" : "hover:ring-2 hover:ring-gray-200 dark:hover:ring-white/15"}`}
      >
        <Avatar user={user} size="w-8 h-8" />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-fade-in fixed right-3 top-[calc(var(--header-h)+4px)] z-50 flex max-h-[min(62dvh,520px)] w-[min(290px,calc(100vw-24px))] flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border border-gray-200 bg-white p-3 shadow-xl shadow-black/10 sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:max-h-[calc(100dvh-80px)] sm:w-96 sm:gap-4 sm:p-4 dark:border-white/15 dark:bg-[#0f1113] dark:shadow-black/40"
        >
          <Link href="/profile" title="Edit profile" className="-m-2 flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
            <Avatar user={user} size="w-10 h-10 sm:w-12 sm:h-12" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold text-gray-900 dark:text-zinc-100">{user.name}</p>
              <p className="truncate text-sm text-gray-500 dark:text-zinc-400">{user.email}</p>
              {region && <p className="text-xs text-gray-400 dark:text-zinc-500">{REGION_LABELS[region] || region}</p>}
            </div>
          </Link>

          <div className="-mx-2 flex flex-col">
            <FeaturedProfileLink />
            <MenuRow
              href="/rank"
              title="Rate My Profile"
              subtitle="Get an AI-powered score on your online presence"
              icon={<><circle cx="12" cy="8" r="6" /><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11" /></>}
            />
            {FEED_ENABLED && (
              <>
                <MenuRow
                  href="/feed/analytics"
                  title="Analytics"
                  subtitle="Impressions, views and followers on your posts"
                  icon={<path d="M3 3v18h18M7 15l4-4 3 3 6-6" />}
                />
                <MenuRow
                  href="/feed/monetization"
                  title="Monetization"
                  subtitle="Your progress toward monthly payouts"
                  icon={<path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />}
                />
              </>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <SectionLabel>Quick links</SectionLabel>
            <div className="-mx-2 flex flex-col">
              {QUICK_LINKS.map((l) => (
                <MenuRow key={l.href} href={l.href} title={l.label} icon={l.icon} />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <SectionLabel>Appearance</SectionLabel>
            <ThemePicker />
            <p className="hidden px-1 text-xs text-gray-400 sm:block dark:text-zinc-500">Auto matches your device.</p>
          </div>

          <div className="h-px bg-gray-100 dark:bg-white/10" />

          <button
            onClick={() => {
              // Nothing of theirs stays on this device after signing out.
              storage.remove(KEYS.session);
              storage.purgeUserData();
              // Stay on this page; it reloads signed out. Pages only for signed-in people send them to sign in.
              signOut({ callbackUrl: window.location.pathname + window.location.search + window.location.hash });
            }}
            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium text-red-500 transition-colors hover:bg-red-50 cursor-pointer dark:hover:bg-red-500/10"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </span>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
