import { RAW_KEYS, storage } from "@/lib/storage";

// Site theme preference: "system" (shown as Auto, and the default) follows the device; stored per browser.
// Every page has dark styles.
export type ThemePref = "system" | "light" | "dark";
// Renamed from "rb_theme" so choices saved while testing reset to the default, Auto (system).
export const THEME_KEY = RAW_KEYS.themePref.name;
export const THEME_EVENT = "rb-theme";

export function readThemePref(): ThemePref {
  const v = storage.getRaw(RAW_KEYS.themePref);
  return v === "light" || v === "dark" ? v : "system";
}

export function prefersDark(pref: ThemePref) {
  return pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
}

// Pages that are always dark, whatever the preference: the dating chat is designed as a dark page.
export function alwaysDark(pathname: string) {
  return pathname.split("/")[1] === "dating";
}

// Runs from the root layout before hydration so dark pages don't flash white.
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(location.pathname.split("/")[1]==="dating"||t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`;
