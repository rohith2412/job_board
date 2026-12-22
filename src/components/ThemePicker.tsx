"use client";

import { useSyncExternalStore } from "react";
import { readThemePref, THEME_EVENT, type ThemePref } from "@/lib/theme";
import { RAW_KEYS, storage } from "@/lib/storage";

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function subscribe(cb: () => void) {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
}

// Appearance setting in the profile menu; Auto follows the device.
export default function ThemePicker() {
  const pref = useSyncExternalStore(subscribe, readThemePref, () => "system" as ThemePref);

  function choose(value: ThemePref) {
    storage.setRaw(RAW_KEYS.themePref, value === "system" ? null : value);
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <div role="radiogroup" aria-label="Theme" className="grid shrink-0 grid-cols-3 divide-x divide-gray-900/10 dark:divide-white/10">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          title={o.value === "system" ? "Matches your device" : undefined}
          role="radio"
          aria-checked={pref === o.value}
          onClick={() => choose(o.value)}
          className={`h-12 cursor-pointer text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current ${
            pref === o.value
              ? "bg-gray-900 text-white dark:bg-white dark:text-black"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
