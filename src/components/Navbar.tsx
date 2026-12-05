"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ThemeToggle";
import { DARK_READY } from "@/lib/theme";

const SECTIONS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/feed", label: "Feed" },
];

function NavbarContent() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 dark:bg-[#0f1113]/80 dark:border-zinc-800">
      <div className="mx-auto max-w-2xl flex items-center justify-between px-6 py-3">
        <Link href="/jobs" className="flex items-center gap-2.5">
          <img
            src="/favicon.png"
            alt="Reblet"
            className="w-8 h-8 rounded-lg"
          />
          <span className="hidden min-[380px]:inline text-lg font-bold text-gray-900 tracking-tight dark:text-white">
            Reblet
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          {DARK_READY.test(pathname) && <ThemeToggle />}
          <nav className="flex items-center rounded-full bg-gray-100 p-0.5 dark:bg-[#0f1113]" aria-label="Sections">
            {SECTIONS.map((s) => {
              const active = pathname === s.href || pathname.startsWith(`${s.href}/`);
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1 text-sm font-medium transition-colors ${
                    active
                      ? "bg-white text-gray-900 shadow-sm dark:bg-white/10 dark:text-white"
                      : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {s.label}
                </Link>
              );
            })}
          </nav>
          {status === "loading" ? (
            <div className="w-8 h-8 rounded-full bg-gray-100 animate-pulse dark:bg-white/10" />
          ) : session?.user ? (
            <Link href="/profile">
              {session.user.image ? (
                <img
                  src={session.user.image}
                  alt={session.user.name || "Profile"}
                  className="w-8 h-8 rounded-full object-cover hover:ring-2 hover:ring-gray-200 transition-all"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-500 hover:ring-2 hover:ring-gray-200 transition-all">
                  {session.user.name?.[0]?.toUpperCase() || "?"}
                </div>
              )}
            </Link>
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
