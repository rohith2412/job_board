"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchPlaces, type PlaceName } from "@/lib/place-search";

const ANYWHERE = "Anywhere";
const REMOTE = "Remote";

// Where the jobs are: type a city, state or country, or open the list and pick one. Picking here replaces the place that
// was chosen; the Filters column is where several are put together.
export default function LocationBox({
  countries,
  chosen,
  remote,
  onPick,
}: {
  // Most jobs first.
  countries: string[];
  chosen: string[];
  remote: boolean;
  onPick: (updates: { location: string | null; remote: string | null }) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  // Every city and state too, fetched the first time the box is used. Until then (or if that fails), the countries.
  const [places, setPlaces] = useState<PlaceName[] | null>(null);
  const asked = useRef(false);

  const all = [...(remote ? [REMOTE] : []), ...chosen];
  const label = all.length > 1 ? `${all[0]} +${all.length - 1}` : (all[0] ?? "");
  const searching = typed.trim() !== "";
  const options = searching
    ? [...(REMOTE.toLowerCase().startsWith(typed.trim().toLowerCase()) ? [REMOTE] : []), ...searchPlaces(places ?? countries.map((c): PlaceName => [c]), typed)]
    : [ANYWHERE, REMOTE, ...countries];

  const show = () => {
    setOpen(true);
    if (asked.current) return;
    asked.current = true;
    fetch("/api/jobs/places")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { places: PlaceName[] }) => setPlaces(d.places))
      .catch(() => { asked.current = false; });
  };
  const close = () => {
    setOpen(false);
    setTyped("");
    setAt(0);
  };
  const pick = (option: string | undefined) => {
    if (!option) return;
    close();
    input.current?.blur();
    onPick({ location: option === ANYWHERE || option === REMOTE ? null : option, remote: option === REMOTE ? "true" : null });
  };
  const isOn = (option: string) => (option === ANYWHERE ? all.length === 0 : all.includes(option));

  // Keep the option the arrow keys are on in view, moving only the list.
  useEffect(() => {
    const el = open ? (list.current?.children[at] as HTMLElement | undefined) : undefined;
    const box = list.current;
    if (!el || !box) return;
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight;
  }, [at, open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) show();
      else if (options.length) setAt((at + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      pick(options[at]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
    }
  };

  return (
    <div className="relative order-last -mt-px w-full sm:order-none sm:-ml-px sm:mt-0 sm:w-60 sm:shrink-0 lg:w-80">
      <svg aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-zinc-500" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="Location"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && options.length ? `${id}-${at}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        placeholder={open && label ? label : "City, state or country"}
        value={open ? typed : label}
        onFocus={show}
        onClick={show}
        onBlur={close}
        onChange={(e) => { setTyped(e.target.value); setAt(0); show(); }}
        onKeyDown={onKeyDown}
        className="h-12 w-full text-ellipsis border border-gray-900 bg-white pl-12 pr-12 text-base text-gray-900 placeholder-gray-500 outline-none focus:shadow-[inset_0_0_0_1px_#111827] sm:h-[52px] dark:border-white/40 dark:bg-transparent dark:text-zinc-100 dark:placeholder-zinc-500 dark:focus:shadow-[inset_0_0_0_1px_#fff]"
      />
      {label && !open ? (
        <button type="button" onClick={() => onPick({ location: null, remote: null })} aria-label="Clear location" className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-zinc-100">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      ) : (
        // Kept out of the tab order: the box itself opens the list.
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Close the list of places" : "Open the list of places"}
          onMouseDown={(e) => { e.preventDefault(); if (open) input.current?.blur(); else input.current?.focus(); }}
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-zinc-100"
        >
          <svg className={`transition-transform ${open ? "rotate-180" : ""}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      )}
      {open && (
        <div className="absolute inset-x-0 top-full z-30 -mt-px border border-gray-900 bg-white shadow-lg dark:border-white/40 dark:bg-[#121214]">
          {options.length ? (
            <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Places" className="relative max-h-72 overflow-y-auto overscroll-contain py-1">
              {options.map((o, i) => (
                <li
                  key={o}
                  id={`${id}-${i}`}
                  role="option"
                  aria-selected={isOn(o)}
                  // Keeps the box focused, so its blur doesn't close the list before the click lands.
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseMove={() => { if (at !== i) setAt(i); }}
                  onClick={() => pick(o)}
                  className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 text-sm sm:min-h-10 ${i === at ? "bg-gray-100 dark:bg-white/10" : ""} ${isOn(o) ? "font-semibold text-gray-900 dark:text-zinc-100" : "text-gray-700 dark:text-zinc-300"}`}
                >
                  <span className="min-w-0 truncate">{o}</span>
                  {isOn(o) && (
                    <svg aria-hidden className="shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path d="M4 12l6 6L20 6" />
                    </svg>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p role="status" className="px-4 py-3 text-sm text-gray-600 dark:text-zinc-400">{places ? "No open jobs there right now." : "Looking…"}</p>
          )}
        </div>
      )}
    </div>
  );
}
