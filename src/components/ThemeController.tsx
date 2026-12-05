"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { DARK_READY, prefersDark, readThemePref, THEME_EVENT } from "@/lib/theme";

// Keeps <html class="dark"> in step with the saved preference on pages that have dark styles.
export default function ThemeController() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => root.classList.toggle("dark", DARK_READY.test(pathname) && prefersDark(readThemePref()));
    apply();
    media.addEventListener("change", apply);
    window.addEventListener(THEME_EVENT, apply);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener(THEME_EVENT, apply);
    };
  }, [pathname]);
  return null;
}
