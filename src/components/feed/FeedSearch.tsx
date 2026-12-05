"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";

const field = "flex h-10 w-full items-center gap-3 rounded-full bg-gray-100 px-4 dark:bg-white/10";

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-gray-500 dark:text-zinc-400" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

// Post search for the header on the feed pages (tablet and up). Shows the current search while on its results.
function Search() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = pathname === "/feed" ? (params.get("q") ?? "") : "";
  const [draft, setDraft] = useState(q);
  const [draftFor, setDraftFor] = useState(q);
  if (draftFor !== q) {
    setDraftFor(q);
    setDraft(q);
  }
  const input = useRef<HTMLInputElement>(null);

  return (
    <form
      role="search"
      className="w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const next = draft.trim();
        router.push(next ? `/feed?q=${encodeURIComponent(next)}` : "/feed");
        input.current?.blur();
      }}
    >
      <label className={`${field} transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-gray-300 dark:focus-within:bg-[#0f1113] dark:focus-within:ring-white/25`}>
        <SearchIcon />
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && input.current?.blur()}
          placeholder="Search posts or #hashtags"
          aria-label="Search posts"
          className="w-full min-w-0 bg-transparent text-[15px] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {draft && (
          <button
            type="button"
            onClick={() => {
              setDraft("");
              input.current?.focus();
            }}
            aria-label="Clear search"
            className="shrink-0 rounded-full bg-gray-400 p-0.5 text-white cursor-pointer dark:bg-zinc-500 dark:text-black"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </label>
    </form>
  );
}

// The current search comes from the URL, so the box waits for it behind a look-alike placeholder.
export default function FeedSearch() {
  return (
    <Suspense
      fallback={
        <div className={field}>
          <SearchIcon />
          <span className="text-[15px] text-gray-500 dark:text-zinc-400">Search posts or #hashtags</span>
        </div>
      }
    >
      <Search />
    </Suspense>
  );
}
