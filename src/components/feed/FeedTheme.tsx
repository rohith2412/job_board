"use client";

import { useEffect } from "react";
import { prefersDark, readThemePref, THEME_EVENT } from "./theme";

// Applies the feed theme to <html> while a feed page is open, and returns the site to light on leaving.
export default function FeedTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => root.classList.toggle("dark", prefersDark(readThemePref()));
    apply();
    media.addEventListener("change", apply);
    window.addEventListener(THEME_EVENT, apply);
    return () => {
      media.removeEventListener("change", apply);
      window.removeEventListener(THEME_EVENT, apply);
      root.classList.remove("dark");
    };
  }, []);
  return null;
}
