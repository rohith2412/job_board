"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import PostCard from "./PostCard";
import { KEYS, storage } from "@/lib/storage";
import { useStored } from "@/lib/storage/react";

type Props = {
  // Filters for /api/feed: sort, tab, topic, q, author.
  query: Record<string, string | undefined>;
  signedIn: boolean;
  fresh?: PublicPost[];
  empty: React.ReactNode;
};

// The first page of each list seen in this visit, so coming back to it (say, from a post) shows posts at once
// while a fresh copy loads in the background. Signed-in readers also keep the last few in storage, so the feed
// shows at once on the next visit too.
const firstPages = new Map<string, { posts: PublicPost[]; nextCursor: string | null }>();

// Loads pages of posts as the reader scrolls. Posts the viewer just made are passed in as `fresh`.
export default function FeedList({ query, signedIn, fresh = [], empty }: Props) {
  const qs = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1]))).toString();
  const [posts, setPosts] = useState<PublicPost[]>(() => firstPages.get(qs)?.posts ?? []);
  const [cursor, setCursor] = useState<string | null>(() => firstPages.get(qs)?.nextCursor ?? null);
  const [done, setDone] = useState(() => (firstPages.has(qs) ? !firstPages.get(qs)!.nextCursor : false));
  const [loading, setLoading] = useState(() => !firstPages.has(qs));
  const [error, setError] = useState(false);
  // Switching lists (a sort tab, a search) shows the new list's saved first page, or placeholders.
  const [listQs, setListQs] = useState(qs);
  if (listQs !== qs) {
    const saved = firstPages.get(qs);
    setListQs(qs);
    setPosts(saved?.posts ?? []);
    setCursor(saved?.nextCursor ?? null);
    setDone(saved ? !saved.nextCursor : false);
    setLoading(!saved);
    setError(false);
  }
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  // From the last visit: shown until the fresh first page arrives (never mixed with it).
  const stored = useStored(KEYS.feedFirstPage, signedIn ? qs : undefined);
  const fromStorage = signedIn && (loading || error) && posts.length === 0 && stored && stored.posts.length > 0 ? stored.posts : null;
  const sentinel = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  const load = useCallback(
    async (from: string | null) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setLoading(true);
      try {
        const res = await fetch(`/api/feed?${qs}${from ? `&cursor=${from}` : ""}`, { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        setPosts((prev) => (from ? [...prev, ...data.posts] : data.posts));
        setCursor(data.nextCursor);
        setDone(!data.nextCursor);
        setError(false);
      } catch {
        setError(true);
      }
      setLoading(false);
      inFlight.current = false;
    },
    [qs]
  );

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed?${qs}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (cancelled) return;
        firstPages.set(qs, { posts: data.posts, nextCursor: data.nextCursor });
        if (signedIn) storage.set(KEYS.feedFirstPage, { posts: data.posts, nextCursor: data.nextCursor }, qs);
        setPosts(data.posts);
        setCursor(data.nextCursor);
        setDone(!data.nextCursor);
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [qs, signedIn]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || done) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && cursor) load(cursor);
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, done, load]);

  const base = fromStorage ?? posts;
  const ids = new Set(base.map((p) => p.id));
  const shown = [...fresh.filter((p) => !ids.has(p.id)), ...base].filter((p) => !removed.has(p.id));

  return (
    <div className="flex flex-col gap-3 px-3 py-3 sm:px-4">
      {shown.map((post) => (
        // Stored cards are swapped for fresh ones (new keys), so likes and counts come from the fresh copy.
        <PostCard key={fromStorage ? `stored:${post.id}` : post.id} post={post} signedIn={signedIn} onDeleted={(id) => {
          setRemoved((s) => new Set(s).add(id));
          for (const [k, page] of firstPages) firstPages.set(k, { ...page, posts: page.posts.filter((p) => p.id !== id) });
          storage.update(KEYS.feedFirstPage, (page) => page && { ...page, posts: page.posts.filter((p) => p.id !== id) }, qs);
        }} />
      ))}
      {!loading && !error && shown.length === 0 && <div className="rounded-2xl border border-dashed border-gray-200 px-6 py-14 text-center dark:border-zinc-800">{empty}</div>}
      {error && (
        <div className="px-6 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">
          Couldn&apos;t load posts.{" "}
          <button onClick={() => load(cursor)} className="font-semibold text-[#1d9bf0] hover:underline cursor-pointer">
            Try again
          </button>
        </div>
      )}
      {loading && !fromStorage &&
        // Placeholder cards in the shape of a post while the next page loads.
        Array.from({ length: shown.length ? 1 : 3 }, (_, i) => (
          <div key={i} aria-hidden="true" className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded-full bg-gray-200 dark:bg-zinc-800" />
                <div className="h-2.5 w-16 rounded-full bg-gray-100 dark:bg-zinc-800/70" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-3 w-full rounded-full bg-gray-100 dark:bg-zinc-800/70" />
              <div className="h-3 w-4/5 rounded-full bg-gray-100 dark:bg-zinc-800/70" />
            </div>
            <div className="mt-5 h-6 border-t border-gray-100 dark:border-zinc-800" />
          </div>
        ))}
      {loading && <span className="sr-only" role="status">Loading posts</span>}
      <div ref={sentinel} aria-hidden="true" />
      {done && shown.length > 4 && <p className="flex items-center gap-3 py-6 text-xs font-medium text-gray-400 before:h-px before:flex-1 before:bg-gray-200 after:h-px after:flex-1 after:bg-gray-200 dark:text-zinc-500 dark:before:bg-zinc-800 dark:after:bg-zinc-800">You&apos;re all caught up</p>}
    </div>
  );
}
