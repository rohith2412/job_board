"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { resolveImage } from "@/lib/avatars";
import ThemePicker from "@/components/ThemePicker";
// import FeaturedProfileLink from "@/components/FeaturedProfileLink";
import MenuRow from "@/components/MenuRow";
// import { FEED_ENABLED } from "@/lib/features";
import DefaultAvatar from "@/components/DefaultAvatar";
import { usePlanAction } from "@/components/usePlanAction";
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

// The avatar in the navbar: opens a menu with the account summary, shortcuts and settings. A sharp box of rows on thin
// lines, like the landing page. That page's shared styles aren't imported here: they'd load its font on every page.
export default function ProfileMenu({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [region, setRegion] = useState("");
  // The hiring emails, once they're on sale, and the plan's page for people who have one.
  const [emails, setEmails] = useState<{ state: string; manage: boolean } | null>(null);
  const { go, busy, problem } = usePlanAction();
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
    // Asked each time: they may have just paid or cancelled.
    if (next) {
      fetch("/api/emails/access", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then(setEmails)
        .catch(() => {});
    }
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
          className="animate-fade-in fixed right-3 top-[calc(var(--header-h)+4px)] z-50 flex max-h-[calc(100dvh-var(--header-h)-24px)] w-[min(300px,calc(100vw-24px))] flex-col divide-y divide-gray-900/10 overflow-y-auto overscroll-contain bg-white shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)] ring-1 ring-gray-900/15 sm:absolute sm:right-0 sm:top-full sm:mt-6 sm:w-[340px] dark:divide-white/10 dark:bg-black dark:ring-white/20"
        >
          <Link href="/profile" title="Edit profile" className="flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-gray-100 focus-visible:bg-gray-100 dark:hover:bg-white/10 dark:focus-visible:bg-white/10">
            <Avatar user={user} size="w-11 h-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold leading-tight text-gray-900 dark:text-white">{user.name}</p>
              <p className="truncate text-sm text-gray-600 dark:text-zinc-400">{user.email}</p>
              {region && <p className="text-sm text-gray-500 dark:text-zinc-400">{REGION_LABELS[region] || region}</p>}
            </div>
          </Link>

          {/* Hidden for now: Get featured, Rate My Profile, Analytics and Monetization. To bring them back, uncomment
              this and the two imports above.
          <div className="flex flex-col divide-y divide-gray-900/10 dark:divide-white/10">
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
          */}

          {QUICK_LINKS.map((l) => (
            <MenuRow key={l.href} href={l.href} title={l.label} icon={l.icon} />
          ))}

          {emails && emails.state !== "hidden" && <MenuRow href="/emails" title="Hiring emails" icon={<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>} />}
          {emails?.manage && (
            <MenuRow
              onClick={() => !busy && go("portal")}
              title={busy ? "One moment" : emails.state === "unpaid" ? "Update your card" : "Manage plan"}
              badge={problem && <span role="alert" className="text-xs font-normal text-red-600 dark:text-red-400">{problem}</span>}
              icon={<><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></>}
            />
          )}

          <ThemePicker />

          <button
            onClick={() => {
              // Nothing of theirs stays on this device after signing out.
              storage.remove(KEYS.session);
              storage.purgeUserData();
              // Stay on this page; it reloads signed out. Pages only for signed-in people send them to sign in.
              signOut({ callbackUrl: window.location.pathname + window.location.search + window.location.hash });
            }}
            className="flex min-h-[52px] shrink-0 cursor-pointer items-center gap-3.5 px-4 text-base font-medium text-red-600 outline-none transition-colors hover:bg-red-50 focus-visible:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/15 dark:focus-visible:bg-red-500/15"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
