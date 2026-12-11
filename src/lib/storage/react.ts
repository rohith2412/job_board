"use client";

// React bindings for the storage engine. They read through useSyncExternalStore, so the server render and
// hydration see "nothing stored" (no mismatch) and the stored value appears in the same commit right after,
// and every component reading a key re-renders when it changes, here or in another tab.

import { useCallback, useSyncExternalStore } from "react";
import { read, readRaw, remove, subscribe, subscribeRaw, write, writeRaw } from "./engine";
import type { RawKey, StorageKey } from "./keys";

const noop = () => () => {};

/** True once the component runs in the browser after hydration. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false
  );
}

/** The stored value for `key` (and `param`), or null; updates when it changes. */
export function useStored<T>(key: StorageKey<T>, param?: string): T | null {
  const sub = useCallback((cb: () => void) => subscribe(key, param, cb), [key, param]);
  return useSyncExternalStore(
    sub,
    () => read(key, param),
    () => null
  );
}

/** Like useState, backed by storage: the value survives reloads and stays in sync across tabs. */
export function useStoredState<T>(key: StorageKey<T>, fallback: T, param?: string): [T, (next: T | null) => void] {
  const value = useStored(key, param);
  const set = useCallback((next: T | null) => (next === null ? remove(key, param) : write(key, next, param)), [key, param]);
  return [value ?? fallback, set];
}

/** A plain-string preference (see RAW_KEYS), null when unset or before hydration. */
export function useRawStored(key: RawKey): string | null {
  const sub = useCallback((cb: () => void) => subscribeRaw(key, cb), [key]);
  return useSyncExternalStore(
    sub,
    () => readRaw(key),
    () => null
  );
}

export function setRaw(key: RawKey, value: string | null) {
  writeRaw(key, value);
}
