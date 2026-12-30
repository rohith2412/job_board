"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { EMAIL_PLANS, planSaving } from "@/lib/email-plans";
import { FRAME, display } from "@/lib/landing-style";

// Loaded after the page, so the jobs never wait for it. It stops moving while off the screen.
const PixelBlast = dynamic(() => import("@/components/reactbits/PixelBlast"), { ssr: false });

const onTheme = (changed: () => void) => {
  const watch = new MutationObserver(changed);
  watch.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => watch.disconnect();
};
const isLight = () => !document.documentElement.classList.contains("dark");

// The hiring emails' pop-up (EmailsAdBox.tsx) as a banner above the first job: the same words, prices and moving pixels,
// laid out wide so the jobs stay close. Phones get a short version, with the prices on one line.
// `side` is for the narrow column of a job's page: the prices stay under the words.
export default function EmailsListAd({ side = false }: { side?: boolean }) {
  const light = useSyncExternalStore(onTheme, isLight, () => false);
  return (
    <aside aria-label="Hiring emails" data-nosnippet className={`relative ${side ? "" : "my-4"} overflow-hidden bg-white text-gray-900 dark:bg-black dark:text-white ${FRAME}`}>
      <div className="absolute inset-0 opacity-20 dark:opacity-30">
        <PixelBlast color={light ? "#111827" : "#ffffff"} lightMode={light} edgeFade={0} glow={0} hoverEffect="none" enableRipples={false} />
      </div>
      {/* A soft edge of the box's own color behind the words keeps them easy to read over the pixels. */}
      <div className={`relative [text-shadow:0_0_6px_#fff,0_0_14px_#fff] dark:[text-shadow:0_0_6px_#000,0_0_14px_#000] ${side ? "" : "md:flex"}`}>
        <div className="flex-1 px-4 py-3 sm:px-5 sm:py-5">
          <p className={`${display.className} -ml-[0.04em] text-2xl font-semibold leading-[0.98] tracking-[-0.04em] sm:tracking-[-0.05em] ${side ? "sm:text-[34px]" : "sm:text-[42px]"}`}>
            Skip the form. <br className="hidden sm:inline" />
            Email HR.
          </p>
          <p className="mt-1.5 text-sm text-gray-700 sm:hidden dark:text-zinc-300">{[...EMAIL_PLANS].reverse().map((p) => `$${p.price} for ${p.name}`).join(" or ")}</p>
          <p className="mt-3 hidden max-w-[330px] text-base leading-snug text-gray-700 sm:block dark:text-zinc-300">The hiring emails companies use, with their open jobs right beside them.</p>
        </div>
        <dl className={`hidden grid-cols-2 divide-x divide-gray-900/15 border-t border-gray-900/15 sm:grid dark:divide-white/20 dark:border-white/20 ${side ? "" : "md:w-56 md:grid-cols-1 md:divide-x-0 md:divide-y md:border-l md:border-t-0"}`}>
          {[...EMAIL_PLANS].reverse().map((p) => (
            <div key={p.id} className="flex flex-col justify-center px-5 py-3">
              <dt className="text-sm leading-tight text-gray-700 dark:text-zinc-300">{p.name}</dt>
              <dd className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className={`${display.className} text-[26px] font-semibold leading-tight tracking-tight tabular-nums`}>${p.price}</span>
                {planSaving(p) > 0 && <span className="bg-black px-2 py-0.5 text-[13px] font-semibold text-white [text-shadow:none] dark:bg-white dark:text-black">Save ${planSaving(p)}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <Link
        href="/pricing"
        prefetch={false}
        className="relative flex h-10 items-center justify-center bg-black text-sm font-semibold text-white transition-colors hover:bg-neutral-800 sm:h-12 sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current dark:bg-white dark:text-black dark:hover:bg-zinc-300"
      >
        Get HR emails
      </Link>
    </aside>
  );
}
