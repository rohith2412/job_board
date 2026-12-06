"use client";

import { useSyncExternalStore } from "react";

// Whether the site is in dark mode right now, following the class the theme script puts on <html>.
function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}

export function useDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}

// Excalidraw loads its hand-drawn fonts from here (public/excalidraw/fonts) instead of a CDN.
export async function loadExcalidraw() {
  (window as unknown as { EXCALIDRAW_ASSET_PATH?: string }).EXCALIDRAW_ASSET_PATH = "/excalidraw/";
  return import("@excalidraw/excalidraw");
}

// Only what the server keeps: live shapes, pen strokes, arrows, text and frames, as plain JSON.
const KEPT = new Set(["rectangle", "diamond", "ellipse", "arrow", "line", "freedraw", "text", "frame"]);
export function toStored(elements: readonly { type: string; isDeleted?: boolean }[]): unknown[] {
  return JSON.parse(JSON.stringify(elements.filter((e) => !e.isDeleted && KEPT.has(e.type))));
}
