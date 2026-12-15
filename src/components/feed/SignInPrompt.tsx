"use client";
/* eslint-disable @next/next/no-img-element -- the app icon is a static file */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, useSession } from "next-auth/react";
import { useEffect, useState } from "react";

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const ASK = "reblet:ask-sign-in";

// Anyone can read the feed. Liking, saving, commenting, posting, following or joining asks a signed-out visitor to
// sign in: those call this, and the popup below opens.
export function askToSignIn() {
  window.dispatchEvent(new Event(ASK));
}

// The sign-in popup, mounted once in the feed's layout. It opens when an action calls askToSignIn() and closes with
// the ×, a tap outside it or Escape.
export default function SignInPrompt() {
  const { status } = useSession();
  const pathname = usePathname();
  const [asked, setAsked] = useState(false);
  const open = asked && status !== "authenticated";

  useEffect(() => {
    const ask = () => setAsked(true);
    window.addEventListener(ASK, ask);
    return () => window.removeEventListener(ASK, ask);
  }, []);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAsked(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  // The feed behind it doesn't scroll while the popup is up.
  useEffect(() => {
    if (!open) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    // On phones it rises from the bottom like a native sheet, within thumb reach; wider screens get a centered card.
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:px-4" role="dialog" aria-modal="true" aria-labelledby="signin-prompt-title">
      <div className="animate-fade-in absolute inset-0 bg-black/50 backdrop-blur-[2px]" onClick={() => setAsked(false)} />
      <div className="animate-sheet-up sm:animate-pop-in relative w-full rounded-t-[28px] bg-white px-6 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] text-center shadow-2xl sm:max-w-sm sm:rounded-3xl sm:p-6 dark:bg-zinc-900 dark:ring-1 dark:ring-white/10">
        <button
          type="button"
          onClick={() => setAsked(false)}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-800 cursor-pointer dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div aria-hidden="true" className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-gray-200 sm:hidden dark:bg-white/15" />
        <img src="/favicon.png" alt="" className="mx-auto h-14 w-14 rounded-2xl shadow-md shadow-black/10 sm:h-12 sm:w-12 sm:rounded-xl" />
        <h2 id="signin-prompt-title" className="mt-4 text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Join the conversation
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-zinc-400">Sign in to post, like, comment and follow people on Reblet.</p>

        <button
          type="button"
          autoFocus
          onClick={() => signIn("google", { callbackUrl: window.location.href })}
          className="press mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-gray-300 bg-white font-semibold text-gray-800 shadow-sm transition-colors hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:bg-white dark:text-gray-900 dark:hover:bg-zinc-100"
        >
          <GoogleLogo />
          Continue with Google
        </button>

        <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className="mt-2 inline-flex h-11 items-center px-3 text-sm font-medium text-gray-500 hover:text-gray-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200">
          Other ways to sign in
        </Link>
        <p className="mt-2 text-xs leading-relaxed text-gray-400 dark:text-zinc-500">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="underline hover:text-gray-600 dark:hover:text-zinc-300">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-gray-600 dark:hover:text-zinc-300">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
