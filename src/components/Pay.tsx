"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { PAY_CLASS, splitPay } from "@/lib/salary-text";

// A pay figure on the salary pages: blurred until someone signs in. The page is stored and the same for everyone, so
// the figure is in its code for search engines, which are told it's locked (lockedPayJsonLd). Who's signed in is only
// known here, in the browser; until then it stays blurred.
export default function Pay({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  if (status === "authenticated") return <span className={PAY_CLASS}>{children}</span>;
  return (
    <>
      <span aria-hidden className={`${PAY_CLASS} pointer-events-none select-none blur-[max(6px,0.35em)]`}>{children}</span>
      <span className="sr-only">hidden until you sign in</span>
    </>
  );
}

// A sentence with its pay figures blurred.
export function PaySentence({ text }: { text: string }) {
  return splitPay(text).map((part, i) => (i % 2 ? <Pay key={i}>{part}</Pay> : part));
}

// `back` is where signing in returns to, if not this page.
export function SignInForPay({ className = "", back }: { className?: string; back?: string }) {
  const { status } = useSession();
  const pathname = usePathname();
  if (status !== "unauthenticated") return null;
  return (
    <div className={`flex flex-col gap-3 border border-gray-900 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-white/40 ${className}`}>
      <p className="text-base text-gray-900 dark:text-zinc-100">
        <strong>Sign in to see the pay.</strong> It&apos;s free.
      </p>
      <Link
        href={`/login?callbackUrl=${encodeURIComponent(back ?? pathname ?? "/salaries")}`}
        prefetch={false}
        rel="nofollow"
        className="inline-flex h-11 shrink-0 items-center justify-center bg-black px-6 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-black dark:hover:bg-zinc-300"
      >
        Sign in
      </Link>
    </div>
  );
}
