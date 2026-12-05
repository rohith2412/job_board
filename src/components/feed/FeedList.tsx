"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import PostCard from "./PostCard";

type Props = {
  tab?: "for-you" | "following";
  author?: string;
  signedIn: boolean;
  fresh?: PublicPost[];
  empty: React.ReactNode;
};

// Loads pages of posts as the reader scrolls. Posts the viewer just made are passed in as `fresh`.
export default function FeedList({ tab = "for-you", author, signedIn, fresh = [], empty }: Props) {
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const sentinel = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);

  const load = useCallback(
    async (from: string | null) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setLoading(true);
      const qs = new URLSearchParams({ tab, ...(author ? { author } : {}), ...(from ? { cursor: from } : {}) });
      try {
        const res = await fetch(`/api/feed?${qs}`, { cache: "no-store" });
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
    [tab, author]
  );

  useEffect(() => {
    let cancelled = false;
    const qs = new URLSearchParams({ tab, ...(author ? { author } : {}) });
    fetch(`/api/feed?${qs}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (cancelled) return;
        setPosts(data.posts);
        setCursor(data.nextCursor);
        setDone(!data.nextCursor);
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tab, author]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || done) return;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && cursor) load(cursor);
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [cursor, done, load]);

  const ids = new Set(posts.map((p) => p.id));
  const shown = [...fresh.filter((p) => !ids.has(p.id)), ...posts].filter((p) => !removed.has(p.id));

  return (
    <div>
      {shown.map((post) => (
        <PostCard key={post.id} post={post} signedIn={signedIn} onDeleted={(id) => setRemoved((s) => new Set(s).add(id))} />
      ))}
      {!loading && !error && shown.length === 0 && <div className="px-6 py-16 text-center">{empty}</div>}
      {error && (
        <div className="px-6 py-10 text-center text-sm text-gray-500 dark:text-zinc-400">
          Couldn&apos;t load posts.{" "}
          <button onClick={() => load(cursor)} className="font-semibold text-green-700 hover:underline cursor-pointer dark:text-green-400">
            Try again
          </button>
        </div>
      )}
      {loading && (
        <div className="flex justify-center py-10" aria-label="Loading posts">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      )}
      <div ref={sentinel} aria-hidden="true" />
      {done && shown.length > 4 && <p className="py-8 text-center text-xs text-gray-400 dark:text-zinc-500">You&apos;re all caught up</p>}
    </div>
  );
}
