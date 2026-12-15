"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Columns a person can hide from the sheet. Company, role, status and Apply always show.
export const OPTIONAL_COLUMNS = [
  { key: "location", label: "Location", width: 136 },
  { key: "level", label: "Level", width: 88 },
  { key: "pay", label: "Pay", width: 120 },
  { key: "posted", label: "Posted", width: 72 },
  { key: "note", label: "Note", width: 44 },
] as const;

export type OptionalColumn = (typeof OPTIONAL_COLUMNS)[number]["key"];

const KEY = "tracker:hiddenColumns";
const EVENT = "tracker:columns";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const read = () => localStorage.getItem(KEY) ?? "";

// Which optional columns are hidden, remembered in this browser.
export function useHiddenColumns(): [Set<OptionalColumn>, (column: OptionalColumn, hidden: boolean) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const hidden = useMemo(() => new Set(raw.split(",").filter(Boolean) as OptionalColumn[]), [raw]);
  const set = useCallback(
    (column: OptionalColumn, hide: boolean) => {
      const next = new Set(hidden);
      if (hide) next.add(column);
      else next.delete(column);
      localStorage.setItem(KEY, [...next].join(","));
      window.dispatchEvent(new Event(EVENT));
    },
    [hidden],
  );
  return [hidden, set];
}
