"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "@/components/feed/Avatar";
import AuthorBadge from "@/components/feed/AuthorBadge";
import FeedHeader from "@/components/feed/FeedHeader";

type Member = PublicUser & { role: "owner" | "member"; isMe: boolean };

// Everyone in a community, its admin (the creator) first and tagged.
export default function MembersView({ slug, name, count }: { slug: string; name: string; count: number }) {
  const [people, setPeople] = useState<Member[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/communities/${slug}/members`, { cache: "no-store" })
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
  }, [slug]);

  async function more() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const d = await fetch(`/api/communities/${slug}/members?cursor=${cursor}`, { cache: "no-store" }).then((r) => r.json());
      setPeople((p) => [...(p ?? []), ...d.people]);
      setCursor(d.nextCursor);
    } catch {}
    setLoadingMore(false);
  }

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title={name} back backHref={`/feed/c/${slug}`}>
        <p className="px-4 pb-2.5 -mt-1.5 text-[13px] text-gray-500 dark:text-zinc-400">
          {count.toLocaleString("en-US")} {count === 1 ? "member" : "members"}
        </p>
      </FeedHeader>
      {people === null ? (
        <ul aria-hidden="true" className="animate-pulse">
          {Array.from({ length: 6 }, (_, i) => (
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
        <p className="px-6 py-14 text-center text-sm text-gray-500 dark:text-zinc-400">No members yet.</p>
      ) : (
        <ul>
          {people.map((p) => (
            <li key={p.id}>
              <Link href={`/feed/u/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                <Avatar name={p.name} image={p.image} official={p.official} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-semibold">{p.name}</span>
                    <AuthorBadge user={p} />
                    {p.isMe && <span className="text-xs text-gray-400 dark:text-zinc-500">You</span>}
                  </span>
                  {p.bio && <span className="block truncate text-sm text-gray-500 dark:text-zinc-400">{p.bio}</span>}
                </span>
                {p.role === "owner" && (
                  <span className="shrink-0 rounded-full bg-gray-900 px-2.5 py-1 text-xs font-bold text-white dark:bg-white dark:text-black">Admin</span>
                )}
              </Link>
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
    </main>
  );
}
