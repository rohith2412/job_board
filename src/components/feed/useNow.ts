"use client";

import { useSyncExternalStore } from "react";

// The current time, rounded to the minute so relative times re-render once a minute at most.
function subscribe(cb: () => void) {
  const id = window.setInterval(cb, 30_000);
  return () => window.clearInterval(id);
}
const snapshot = () => Math.floor(Date.now() / 60_000) * 60_000;

export function useNow() {
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}
