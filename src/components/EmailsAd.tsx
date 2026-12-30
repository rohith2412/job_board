"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { adNext, adRetry, adWait, popUpFits } from "@/lib/emails-ad";
import { RAW_KEYS } from "@/lib/storage";
import { setRaw, useHydrated, useRawStored } from "@/lib/storage/react";

// When the ad for the hiring emails shows: a pop-up in the middle of any page but the job lists, for anyone who could buy a plan. Closing
// it, or opening the plans, puts it away for 20 minutes on this device. Crawlers never see it. EmailsAdBox.tsx is its look.

// Just enough for the page to appear first.
const FIRST_MS = 300;
const RETRY_MS = 1_000;
// On phones the cookie question gets this long on its own. Many people never answer it, so the ad doesn't wait for good.
const COOKIE_MS = 6_000;
// Phones pause a page's timers while it's in the background, so a long wait is counted in short steps.
const STEP_MS = 15_000;
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless/i;

// Another box is open over the page, or nobody is looking at it.
const busy = () => document.hidden || Boolean(document.querySelector('dialog[open], [aria-modal="true"]'));
const onPhone = () => window.matchMedia("(max-width: 767px)").matches;

// Its look, font and moving background are fetched only when it opens, so no page waits for them.
const loadBox = () => import("@/components/EmailsAdBox");
const EmailsAdBox = dynamic(loadBox, { ssr: false });

export default function EmailsAd() {
  const hydrated = useHydrated();
  const fits = popUpFits(usePathname() ?? "");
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
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;
    const cookiesUntil = Date.now() + COOKIE_MS;
    const later = (ms: number) => {
      if (!stopped) timer = setTimeout(check, ms);
    };
    const check = async () => {
      const wait = adWait(closedAt);
      if (wait > 0) return later(Math.min(wait, STEP_MS));
      if (busy() || (!answered && onPhone() && Date.now() < cookiesUntil)) return later(RETRY_MS);
      // Both at once, so it opens as soon as we know they may see it. Either can fail on a bad connection: try again.
      const [state, loaded] = await Promise.all([
        fetch("/api/emails/access", { cache: "no-store" })
          .then(async (res) => (res.ok ? (await res.json())?.state : null))
          .catch(() => null),
        loadBox().then(() => true, () => false),
      ]);
      if (stopped) return;
      const next = adNext(state, loaded);
      if (next === "rest") return rest();
      if (next === "retry") return later(adRetry(failures++));
      // Another box may have opened while we asked.
      if (busy()) return later(RETRY_MS);
      setShownFor(closedAt);
    };
    later(FIRST_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [hydrated, fits, shown, answered, closedAt]);

  return shown && fits ? <EmailsAdBox onClose={rest} /> : null;
}
