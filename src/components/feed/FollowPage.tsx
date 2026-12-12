"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";
import FeedHeader from "./FeedHeader";

type Person = PublicUser & { followedByMe: boolean; isMe: boolean };
export type FollowTab = "followers" | "following";

// The page at /feed/u/<id>/followers and /following: who follows a profile, or who it follows, with a
// Follow button on each person. The two tabs are links, so each list has its own address.
export default function FollowPage({
  userId,
  name,
  tab,
  counts: initialCounts,
}: {
  userId: string;
  name: string;
  tab: FollowTab;
  counts: { followers: number; following: number };
}) {
  const router = useRouter();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [counts, setCounts] = useState(initialCounts);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/users/${userId}/connections?type=${tab}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setPeople(d.people);
        setCursor(d.nextCursor);
      })
      .catch(() => !cancelled && setPeople([]));
    return () => {
      cancelled = true;
    };
  }, [userId, tab]);

  async function more() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const d = await fetch(`/api/feed/users/${userId}/connections?type=${tab}&cursor=${cursor}`, { cache: "no-store" }).then((r) => r.json());
      setPeople((p) => [...(p ?? []), ...d.people]);
      setCursor(d.nextCursor);
    } catch {}
    setLoadingMore(false);
  }

  async function toggle(person: Person) {
    setBusy(person.id);
    const res = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: person.id }),
    });
    if (res.status === 401) router.push(`/login?callbackUrl=${encodeURIComponent(`/feed/u/${userId}/${tab}`)}`);
    else if (res.ok) {
      const d = await res.json();
      setPeople((list) => list?.map((p) => (p.id === person.id ? { ...p, followedByMe: d.following } : p)) ?? null);
      // Following someone from your own lists changes your own "following" count.
      fetch(`/api/feed/users/${userId}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((u) => u && setCounts({ followers: u.counts.followers, following: u.counts.following }))
        .catch(() => {});
    }
    setBusy(null);
  }

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title={name} back backHref={`/feed/u/${userId}`}>
        <nav aria-label={`${name}'s connections`} className="grid grid-cols-2">
          {(["followers", "following"] as const).map((t) => (
            <Link
              key={t}
              href={`/feed/u/${userId}/${t}`}
              replace
              scroll={false}
              aria-current={tab === t ? "page" : undefined}
              className="relative py-3 text-center text-sm font-semibold transition-colors hover:bg-gray-50 dark:hover:bg-white/5"
            >
              <span className={tab === t ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>
                {counts[t].toLocaleString("en-US")} {t === "following" ? "Following" : counts[t] === 1 ? "Follower" : "Followers"}
              </span>
              {tab === t && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white" />}
            </Link>
          ))}
        </nav>
      </FeedHeader>
        <div className="pb-[env(safe-area-inset-bottom)]">
          {people === null ? (
            <ul aria-hidden="true" className="animate-pulse">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3">
                  <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-zinc-800" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-32 rounded-full bg-gray-200 dark:bg-zinc-800" />
                    <div className="h-2.5 w-48 rounded-full bg-gray-100 dark:bg-zinc-800/70" />
                  </div>
                </li>
              ))}
            </ul>
          ) : people.length === 0 ? (
            <p className="px-6 py-14 text-center text-sm text-gray-500 dark:text-zinc-400">
              {tab === "followers" ? "No followers yet." : "Not following anyone yet."}
            </p>
          ) : (
            <ul>
              {people.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                  <Link href={`/feed/u/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={p.name} image={p.image} official={p.official} size={44} />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-semibold hover:underline">{p.name}</span>
                        <AuthorBadge user={p} />
                      </span>
                      {p.bio && <span className="block truncate text-sm text-gray-500 dark:text-zinc-400">{p.bio}</span>}
                    </span>
                  </Link>
                  {!p.isMe && (
                    <button
                      onClick={() => toggle(p)}
                      disabled={busy === p.id}
                      className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                        p.followedByMe
                          ? "border border-gray-300 hover:border-red-300 hover:text-red-600 dark:border-zinc-700 dark:hover:border-red-500/50 dark:hover:text-red-400"
                          : "bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                      }`}
                    >
                      {p.followedByMe ? "Following" : "Follow"}
                    </button>
                  )}
                </li>
              ))}
              {cursor && (
                <li className="flex justify-center py-3">
                  <button onClick={more} disabled={loadingMore} className="text-sm font-semibold text-[#1d9bf0] hover:underline cursor-pointer disabled:opacity-50">
                    {loadingMore ? "Loading…" : "Show more"}
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
    </main>
  );
}
