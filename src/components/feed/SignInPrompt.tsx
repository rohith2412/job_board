"use client";
/* eslint-disable @next/next/no-img-element -- the app icon is a static file */

import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import { useEffect, useState } from "react";

// Closing the popup keeps it away for the rest of this tab; it comes back on the next visit.
const DISMISSED_KEY = "rb_signin_prompt_closed";

function rememberClosed() {
  try {
    sessionStorage.setItem(DISMISSED_KEY, "1");
  } catch {}
}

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

// A sign-in popup for visitors who aren't signed in, shown a moment after the feed opens.
export default function SignInPrompt() {
  const { status } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (status !== "unauthenticated") return;
    const timer = setTimeout(() => {
      let closed = false;
      try {
        closed = sessionStorage.getItem(DISMISSED_KEY) === "1";
      } catch {}
      if (!closed) setOpen(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      rememberClosed();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function close() {
    setOpen(false);
    rememberClosed();
  }

  if (!open || status !== "unauthenticated") return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-labelledby="signin-prompt-title">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={close} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div className="relative w-full max-w-sm rounded-t-3xl bg-white p-6 pb-[max(24px,env(safe-area-inset-bottom))] text-center shadow-2xl sm:rounded-3xl sm:pb-6 dark:bg-zinc-900 dark:ring-1 dark:ring-white/10">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 cursor-pointer dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>

        <img src="/favicon.png" alt="" className="mx-auto h-12 w-12 rounded-xl" />
        <h2 id="signin-prompt-title" className="mt-4 text-xl font-extrabold tracking-tight text-gray-900 dark:text-white">
          Join the conversation
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-500 dark:text-zinc-400">Sign in to post, like, comment and follow people on Reblet.</p>

        <button
          type="button"
          autoFocus
          onClick={() => signIn("google", { callbackUrl: window.location.href })}
          className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-gray-300 bg-white font-semibold text-gray-800 transition-colors hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:bg-white dark:text-gray-900 dark:hover:bg-zinc-100"
        >
          <GoogleLogo />
          Continue with Google
        </button>

        <Link href="/login?callbackUrl=/feed" className="mt-4 inline-block text-sm font-medium text-gray-500 hover:text-gray-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200">
          Other ways to sign in
        </Link>
      </div>
    </div>
  );
}
