"use client";

import { useSyncExternalStore } from "react";
import type { LogoLook } from "@/lib/logo-look";

// The company the landing page is pointing at right now: named in its headline and framed in its logo square.
export type Spotlight = { name: string; logo: string } & LogoLook;

let current: Spotlight | null = null;
const listeners = new Set<() => void>();

export function setSpotlight(next: Spotlight | null) {
  if (next?.name === current?.name) return;
  current = next;
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};

export const useSpotlight = () => useSyncExternalStore(subscribe, () => current, () => null);
