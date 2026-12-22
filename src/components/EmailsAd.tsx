"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { adFits, adWait } from "@/lib/emails-ad";
import { RAW_KEYS } from "@/lib/storage";
import { setRaw, useHydrated, useRawStored } from "@/lib/storage/react";

// When the ad for the hiring emails shows: a pop-up in the middle of any page, for anyone who could buy a plan. Closing
// it, or opening the plans, puts it away for 20 minutes on this device. Crawlers never see it. EmailsAdBox.tsx is its look.

// Just enough for the page to appear first.
const FIRST_MS = 300;
const RETRY_MS = 1_000;
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;

// Something else is asking for an answer: a box over the page, or on phones the cookie question in the same place.
const busy = (answered: boolean) =>
  document.hidden || Boolean(document.querySelector('dialog[open], [aria-modal="true"]')) || (!answered && window.matchMedia("(max-width: 767px)").matches);

// Its look, font and moving background are fetched only when it opens, so no page waits for them.
const loadBox = () => import("@/components/EmailsAdBox");
const EmailsAdBox = dynamic(loadBox, { ssr: false });

export default function EmailsAd() {
  const hydrated = useHydrated();
  const fits = adFits(usePathname() ?? "");
  const answered = Boolean(useRawStored(RAW_KEYS.cookieConsent));
  const stored = Number(useRawStored(RAW_KEYS.emailsAdClosedAt)) || 0;
  // Also kept here, for browsers that don't let the site store anything.
  const [closedHere, setClosedHere] = useState(0);
  const closedAt = Math.max(stored, closedHere);
  // The `closedAt` it was shown for, so closing it (here or in another tab) hides it.
  const [shownFor, setShownFor] = useState<number | null>(null);
  const shown = shownFor === closedAt;

  const rest = () => {
    const now = Date.now();
    setClosedHere(now);
    setRaw(RAW_KEYS.emailsAdClosedAt, String(now));
  };

  useEffect(() => {
    if (!hydrated || !fits || shown || BOT.test(navigator.userAgent) || navigator.webdriver) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      if (busy(answered)) {
        timer = setTimeout(check, RETRY_MS);
        return;
      }
      // Both at once, so it opens as soon as we know they may see it.
      loadBox().catch(() => {});
      const res = await fetch("/api/emails/access", { cache: "no-store" }).catch(() => null);
      const state = res?.ok ? (await res.json().catch(() => null))?.state : null;
      if (stopped || !state) return;
      // They have a plan, or the emails aren't on sale: not asked again for a while either.
      if (state === "none") setShownFor(closedAt);
      else rest();
    };
    timer = setTimeout(check, Math.max(FIRST_MS, adWait(closedAt)));
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [hydrated, fits, shown, answered, closedAt]);

  return shown && fits ? <EmailsAdBox onClose={rest} /> : null;
}
