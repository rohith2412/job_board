"use client";

import { useEffect, useSyncExternalStore } from "react";
import LineWaves from "@/components/reactbits/LineWaves";

const watchTheme = (changed: () => void) => {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

const TALL = "(max-aspect-ratio: 1/1)";
const watchShape = (changed: () => void) => {
  const query = window.matchMedia(TALL);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};
const isTall = () => window.matchMedia(TALL).matches;

// Every edge fades to nothing over a share of the screen's own width and height, so it's as soft on a phone as on a desktop.
const fade = (share: number) => {
  const stops = `transparent, #000 ${share}%, #000 ${100 - share}%, transparent`;
  return { maskImage: `linear-gradient(to right, ${stops}), linear-gradient(to bottom, ${stops})`, maskComposite: "intersect" };
};

// The slow lines behind the first screen of the landing and sign-in pages. They fill it and scroll away with it, are drawn as dark ink in
// light mode, and all but hold still for people who ask for less motion.
export default function HomeBackground() {
  const dark = useSyncExternalStore(watchTheme, isDark, () => true);
  // The component's own fade is measured against the height, so on a phone held upright it would cover the lines
  // completely: there the fade above does all of it.
  const tall = useSyncExternalStore(watchShape, isTall, () => false);
  // What shows when the page is pulled past its top or bottom goes black with it (globals.css), on these pages only.
  useEffect(() => {
    document.documentElement.classList.add("black-page");
    return () => document.documentElement.classList.remove("black-page");
  }, []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(100svh-var(--header-h))]" style={fade(tall ? 35 : 18)}>
      <LineWaves speed={0.1} brightness={0.2} warpIntensity={0.75} warpScale={0.85} edgeFade={tall ? 0 : 0.93} lightMode={!dark} />
    </div>
  );
}
