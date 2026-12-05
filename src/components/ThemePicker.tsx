"use client";

import { useSyncExternalStore } from "react";
import { readThemePref, THEME_EVENT, THEME_KEY, type ThemePref } from "@/lib/theme";

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function subscribe(cb: () => void) {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
}

// Appearance setting on the profile page; Auto follows the device.
export default function ThemePicker() {
  const pref = useSyncExternalStore(subscribe, readThemePref, () => "system" as ThemePref);

  function choose(value: ThemePref) {
    try {
      if (value === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, value);
    } catch {}
    window.dispatchEvent(new Event(THEME_EVENT));
  }

  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-white/10">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={pref === o.value}
          onClick={() => choose(o.value)}
          className={`rounded-lg py-2 text-sm font-medium transition-colors cursor-pointer ${
            pref === o.value
              ? "bg-white text-gray-900 shadow-sm dark:bg-[#0f1113] dark:text-white"
              : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
