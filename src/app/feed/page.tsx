"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import type { PublicPost } from "@/lib/social";
import { topicOf } from "@/lib/topics";
import Composer from "@/components/feed/Composer";
import FeedList from "@/components/feed/FeedList";
import PhotoNudge from "@/components/feed/PhotoNudge";
import SalariesCard from "@/components/feed/SalariesCard";
import { useHideOnScroll } from "@/components/feed/useHideOnScroll";

const TABS = [
  { key: "hot", label: "For you" },
  { key: "new", label: "Latest" },
  { key: "top", label: "Top" },
  { key: "following", label: "Following" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function FeedPage() {
  const { data: session, status } = useSession();
  const params = useSearchParams();
  const [tab, setTab] = useState<TabKey>("hot");
  const [fresh, setFresh] = useState<PublicPost[]>([]);
  const signedIn = Boolean(session?.user);

  const saved = params.get("tab") === "saved";
  const q = params.get("q") ?? "";
  const topic = topicOf(params.get("topic"));

  const query = saved
    ? { tab: "saved", sort: "new" }
    : { sort: tab === "following" ? "new" : tab, ...(tab === "following" ? { tab: "following" } : {}), ...(topic ? { topic: topic.value } : {}), ...(q ? { q } : {}) };
  const router = useRouter();
  // Phones have no room for the search box in the top bar, so the page header carries its own.
  const [searchOpen, setSearchOpen] = useState(false);
  const [draft, setDraft] = useState(q);
  const [draftFor, setDraftFor] = useState(q);
  if (draftFor !== q) {
    setDraftFor(q);
    setDraft(q);
  }
  const showSearch = !saved && (searchOpen || Boolean(q));

  // The title and tabs slide away while scrolling down, unless the search box is open.
  const hideHeader = useHideOnScroll(!showSearch);

  const title = saved ? "Saved" : q ? `Results for “${q}”` : topic ? topic.label : "Home";

  return (
    <main className="min-h-screen w-full">
      <div
        className={`sticky top-[var(--header-h)] z-30 border-b border-gray-100 bg-white/85 backdrop-blur-md transition-[translate,opacity] duration-200 dark:border-zinc-800 dark:bg-[#121214]/85 ${hideHeader ? "pointer-events-none -translate-y-full opacity-0" : ""}`}
      >
        <div className="flex items-center gap-3 px-4 pt-3">
          {(saved || q || topic) && (
            <Link href="/feed" aria-label="Back to home" className="-ml-2 p-1.5 hover:bg-gray-100 dark:hover:bg-white/10">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </Link>
          )}
          <h1 className="min-w-0 flex-1 truncate text-xl font-extrabold">{title}</h1>
          {!saved && (
            <button
              type="button"
              onClick={() => {
                if (showSearch) document.getElementById("feed-search")?.focus();
                else setSearchOpen(true);
              }}
              aria-label="Search posts"
              aria-expanded={showSearch}
              className="-mr-2 p-2 text-gray-700 transition-colors hover:bg-gray-100 cursor-pointer sm:hidden dark:text-zinc-300 dark:hover:bg-white/10"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </button>
          )}
        </div>
        {showSearch && (
          <form
            role="search"
            className="px-4 pt-3 sm:hidden"
            onSubmit={(e) => {
              e.preventDefault();
              const next = draft.trim();
              router.push(next ? `/feed?q=${encodeURIComponent(next)}` : "/feed");
              (document.activeElement as HTMLElement | null)?.blur();
            }}
          >
            <label className="flex items-center gap-3 bg-gray-100 px-4 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-gray-300 dark:bg-white/10 dark:focus-within:bg-[#121214] dark:focus-within:ring-white/25">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-gray-500 dark:text-zinc-400" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                id="feed-search"
                autoFocus={!q}
                type="search"
                enterKeyHint="search"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && !q) setSearchOpen(false);
                }}
                placeholder="Search posts or #hashtags"
                aria-label="Search posts"
                className="w-full min-w-0 bg-transparent text-base focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {draft && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft("");
                    document.getElementById("feed-search")?.focus();
                  }}
                  aria-label="Clear search"
                  className="shrink-0 bg-gray-400 p-0.5 text-white cursor-pointer dark:bg-zinc-500 dark:text-black"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
                </button>
              )}
            </label>
          </form>
        )}
        {!saved && (
          <>
            <div role="tablist" aria-label="Sort" className="mt-1 grid grid-cols-4">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className="relative py-3 text-[15px] font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-white/5"
                >
                  <span className={tab === t.key ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>{t.label}</span>
                  {tab === t.key && <span className="absolute bottom-0 left-1/2 h-[3px] w-14 -translate-x-1/2 bg-gray-900 dark:bg-white" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {!saved && !q && signedIn && <PhotoNudge />}

      {!saved && !q && (status === "loading" ? null : signedIn ? (
        <Composer
          name={session!.user!.name ?? "You"}
          image={session!.user!.image ?? ""}
          defaultTopic={topic?.value}
          onPosted={(post) => setFresh((f) => [post, ...f])}
        />
      ) : (
        <div className="flex flex-col items-start gap-3 border-b border-gray-100 px-4 py-5 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Join the conversation</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400">Share wins, ask questions and follow other students on the same hunt.</p>
          </div>
          <Link href="/login?callbackUrl=/feed" className="shrink-0 bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
            Sign in
          </Link>
        </div>
      ))}

      {!saved && !q && !topic && <SalariesCard />}

      <FeedList
        key={JSON.stringify(query)}
        query={query}
        signedIn={signedIn}
        fresh={!saved && !q && tab !== "top" && (!topic || fresh.some((p) => p.topic === topic.value)) ? fresh : []}
        empty={
          <div className="flex flex-col items-center gap-2">
            <p className="font-semibold">{saved ? "No saved posts yet" : q ? "No posts match your search" : tab === "following" ? "Nothing here yet" : "Be the first to post"}</p>
            <p className="max-w-xs text-sm text-gray-500 dark:text-zinc-400">
              {saved
                ? "Tap the bookmark on any post to save it for later."
                : tab === "following"
                  ? "Follow people from their profile or from Who to follow to see their posts here."
                  : "Share an offer, an interview story or a question."}
            </p>
          </div>
        }
      />
    </main>
  );
}
