"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import PixelBlast from "@/components/reactbits/PixelBlast";
import { EMAIL_PLANS, type EmailPlan } from "@/lib/email-plans";
import { FRAME, display } from "@/lib/landing-style";

// What a plan saves against paying the monthly price for as long. Real money off, not a made-up "was" price.
const monthly = EMAIL_PLANS.find((p) => p.months === 1)!;
const saving = (p: EmailPlan) => monthly.price * p.months - p.price;

// The look of the hiring emails' ad (EmailsAd.tsx decides when it shows): the landing page's black or white box, thin
// lines, headline and big numbers, over slow pixels in the same ink, which don't react to the mouse. Only the X closes
// it, and Escape for people on a keyboard.
export default function EmailsAdBox({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!box.current || box.current.open) return;
    box.current.showModal();
    // Not the close button, which would show as selected.
    box.current.focus();
  }, []);
  const light = !document.documentElement.classList.contains("dark");

  return (
    <dialog
      ref={box}
      tabIndex={-1}
      aria-labelledby="emails-ad-title"
      onClose={onClose}
      className={`animate-pop-in m-auto max-h-[calc(100dvh-1.5rem)] w-[min(440px,calc(100vw-2rem))] overflow-y-auto bg-white text-left text-gray-900 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)] outline-none backdrop:bg-black/50 backdrop:backdrop-blur-[2px] dark:bg-black dark:text-white dark:backdrop:bg-black/70 ${FRAME}`}
    >
      <div className="absolute inset-0 opacity-20 dark:opacity-30">
        <PixelBlast color={light ? "#111827" : "#ffffff"} lightMode={light} edgeFade={0} glow={0} hoverEffect="none" enableRipples={false} />
      </div>
      <button
        onClick={onClose}
        aria-label="Close"
        className="absolute right-0 top-0 z-10 flex h-12 w-12 cursor-pointer items-center justify-center transition-colors hover:bg-gray-900 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:hover:bg-white dark:hover:text-black"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {/* A soft edge of the box's own color behind the words keeps them easy to read over the pixels. */}
      <div className="relative [text-shadow:0_0_6px_#fff,0_0_14px_#fff] dark:[text-shadow:0_0_6px_#000,0_0_14px_#000]">
        <div className="px-5 pb-8 pt-14 sm:px-6">
          <h2 id="emails-ad-title" className={`${display.className} -ml-[0.04em] text-[min(12vw,54px)] font-semibold leading-[0.98] tracking-[-0.055em]`}>
            Skip the form.
            <br />
            Email HR.
          </h2>
          <p className="mt-4 max-w-[330px] text-lg leading-snug text-gray-700 dark:text-zinc-300">The hiring emails companies use, with their open jobs right beside them.</p>
        </div>
        <dl className="grid grid-cols-2 divide-x divide-gray-900/15 border-t border-gray-900/15 dark:divide-white/20 dark:border-white/20">
          {[...EMAIL_PLANS].reverse().map((p) => (
            <div key={p.id} className="px-5 py-4 sm:px-6">
              <dt className="text-base leading-tight text-gray-700 dark:text-zinc-300">{p.name}</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className={`${display.className} text-[32px] font-semibold leading-tight tracking-tight tabular-nums`}>${p.price}</span>
                {saving(p) > 0 && <span className="bg-gray-900 px-2 py-0.5 text-sm font-semibold text-white [text-shadow:none] dark:bg-white dark:text-black">Save ${saving(p)}</span>}
              </dd>
              <dd className="mt-0.5 text-sm leading-tight text-gray-700 dark:text-zinc-300">{saving(p) > 0 ? `Instead of $${monthly.price * p.months} paid monthly` : "Cancel anytime"}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Link
        href="/pricing"
        onClick={onClose}
        className="relative flex h-16 items-center justify-center bg-gray-900 text-lg font-semibold text-white transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:bg-white dark:text-black dark:hover:bg-zinc-300"
      >
        Get HR emails
      </Link>
    </dialog>
  );
}
