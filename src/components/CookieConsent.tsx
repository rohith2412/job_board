"use client";

import { RAW_KEYS } from "@/lib/storage";
import { setRaw, useHydrated, useRawStored } from "@/lib/storage/react";

export default function CookieConsent() {
  // Shown after hydration to anyone who hasn't answered yet; the answer is remembered on this device.
  const hydrated = useHydrated();
  const answer = useRawStored(RAW_KEYS.cookieConsent);
  const visible = hydrated && !answer;

  function accept() {
    setRaw(RAW_KEYS.cookieConsent, "accepted");
  }

  function decline() {
    setRaw(RAW_KEYS.cookieConsent, "declined");
  }

  if (!visible) return null;

  return (
    // Sits under pop-ups such as the feed's sign-in sheet, and above the feed's tab bar on phones.
    <div className="above-tabbar pointer-events-none fixed bottom-0 left-0 right-0 z-[45] p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-6">
      <div className="animate-sheet-up sm:animate-pop-in pointer-events-auto bg-white shadow-[0_16px_40px_-16px_rgba(0,0,0,0.35)] ring-1 ring-gray-900/15 sm:max-w-[380px] dark:bg-black dark:ring-white/20">
        <p className="px-4 py-3.5 text-[15px] leading-snug text-gray-600 dark:text-zinc-300">
          <span className="font-semibold text-gray-900 dark:text-white">We use cookies</span> and analytics to improve your experience and understand how our site is used.
        </p>
        <div className="grid grid-cols-2 border-t border-gray-900/10 dark:border-white/15">
          <button
            onClick={decline}
            className="h-12 cursor-pointer text-[15px] font-semibold text-gray-900 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:text-white dark:hover:bg-white/10"
          >
            Decline
          </button>
          <button
            onClick={accept}
            className="h-12 cursor-pointer bg-gray-900 text-[15px] font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:bg-white dark:text-black dark:hover:bg-zinc-300"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
