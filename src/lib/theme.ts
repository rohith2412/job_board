import { RAW_KEYS, storage } from "@/lib/storage";

// Site theme preference: "system" follows the device; stored per browser.
export type ThemePref = "system" | "light" | "dark";
// Renamed from "rb_theme" so choices saved while testing reset to the default, Auto (system).
export const THEME_KEY = RAW_KEYS.themePref.name;
export const THEME_EVENT = "rb-theme";

// Pages with dark styles. Other pages (blog, ...) stay light until they get them.
export const DARK_READY = /^\/(jobs|feed|profile|notifications|login|admin|notes|n)(\/|$)/;

export function readThemePref(): ThemePref {
  const v = storage.getRaw(RAW_KEYS.themePref);
  return v === "light" || v === "dark" ? v : "system";
}

export function prefersDark(pref: ThemePref) {
  return pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
}

// Runs from the root layout before hydration so dark pages don't flash white.
export const THEME_BOOT_SCRIPT = `(function(){try{if(!${DARK_READY}.test(location.pathname))return;var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`;
