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
    <div className="above-tabbar fixed bottom-0 left-0 right-0 z-[45] p-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:p-6">
      <div className="animate-sheet-up sm:animate-pop-in mx-auto max-w-xl bg-white/95 backdrop-blur-xl dark:bg-[#0f1113]/95 rounded-2xl border border-gray-200 dark:border-white/15 shadow-xl shadow-black/10 p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-1">
            We use cookies
          </p>
          <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">
            We use cookies and analytics to improve your experience and understand how our site is used.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 shrink-0 sm:flex sm:items-center">
          <button
            onClick={decline}
            className="press h-10 px-4 rounded-full text-sm sm:text-xs font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300 hover:bg-gray-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Decline
          </button>
          <button
            onClick={accept}
            className="h-10 px-5 rounded-full text-sm sm:text-xs font-semibold bg-green-300 text-black border-2 border-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all cursor-pointer"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
