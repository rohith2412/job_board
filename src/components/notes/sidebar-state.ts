"use client";

import { useCallback, useSyncExternalStore } from "react";

// Whether the notes sidebar is hidden, and how wide it is, remembered on this device.
const KEY = "rb_notes_sidebar";
const listeners = new Set<() => void>();
type State = { collapsed: boolean; width: number; railHidden: boolean; railShut: string[] };
const DEFAULT: State = { collapsed: false, width: 272, railHidden: false, railShut: [] };
let cache: { raw: string | null; value: State } | null = null;

function read(): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (cache && cache.raw === raw) return cache.value;
  let value = DEFAULT;
  try {
    const v = raw ? (JSON.parse(raw) as Partial<State>) : {};
    value = {
      collapsed: v.collapsed === true,
      width: Math.min(420, Math.max(220, Number(v.width) || DEFAULT.width)),
      railHidden: v.railHidden === true,
      railShut: Array.isArray(v.railShut) ? v.railShut.filter((x): x is string => typeof x === "string").slice(0, 10) : [],
    };
  } catch {}
  cache = { raw, value };
  return value;
}

function write(next: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useSidebar() {
  const state = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const toggle = useCallback(() => write({ ...read(), collapsed: !read().collapsed }), []);
  const setWidth = useCallback((width: number) => write({ ...read(), width: Math.min(420, Math.max(220, Math.round(width))) }), []);
  return { ...state, toggle, setWidth };
}

// The column beside a page: whether it's minimized, and which of its cards are folded.
export function usePageRail() {
  const { railHidden, railShut } = useSyncExternalStore(subscribe, read, () => DEFAULT);
  const toggleRail = useCallback(() => write({ ...read(), railHidden: !read().railHidden }), []);
  const toggleCard = useCallback((id: string) => {
    const s = read();
    write({ ...s, railShut: s.railShut.includes(id) ? s.railShut.filter((x) => x !== id) : [...s.railShut, id] });
  }, []);
  return { hidden: railHidden, shut: railShut, toggleRail, toggleCard };
}
