"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { alwaysDark, prefersDark, readThemePref, THEME_EVENT } from "@/lib/theme";

// Keeps <html class="dark"> in step with the saved preference (Auto follows the device), except on always-dark pages.
export default function ThemeController() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => root.classList.toggle("dark", alwaysDark(pathname ?? "") || prefersDark(readThemePref()));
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
