"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";

type Person = PublicUser & { followedByMe: boolean; isMe: boolean };
export type FollowTab = "followers" | "following";

// A sheet listing a profile's followers or the people it follows, with a Follow button on each.
export default function FollowList({
  userId,
  name,
  tab,
  counts,
  onTab,
  onClose,
  onFollowChange,
}: {
  userId: string;
  name: string;
  tab: FollowTab;
  counts: { followers: number; following: number };
  onTab: (tab: FollowTab) => void;
  onClose: () => void;
  onFollowChange?: () => void;
}) {
  const router = useRouter();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [loadedTab, setLoadedTab] = useState<FollowTab | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  if (loadedTab !== tab && people !== null) {
    setPeople(null);
    setCursor(null);
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/users/${userId}/connections?type=${tab}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setPeople(d.people);
        setCursor(d.nextCursor);
        setLoadedTab(tab);
      })
      .catch(() => {
        if (cancelled) return;
        setPeople([]);
        setLoadedTab(tab);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, tab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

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
    if (res.status === 401) router.push(`/login?callbackUrl=/feed/u/${userId}`);
    else if (res.ok) {
      const d = await res.json();
      setPeople((list) => list?.map((p) => (p.id === person.id ? { ...p, followedByMe: d.following } : p)) ?? null);
      onFollowChange?.();
    }
    setBusy(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={`${name}'s ${tab}`}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none sm:max-w-md sm:rounded-3xl dark:bg-zinc-900"
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-4">
          <h2 className="truncate text-lg font-bold">{name}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-500 hover:bg-gray-100 cursor-pointer dark:text-zinc-400 dark:hover:bg-white/10">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>
        <div role="tablist" className="mt-2 grid grid-cols-2 border-b border-gray-100 dark:border-zinc-800">
          {(["followers", "following"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => onTab(t)}
              className="relative py-3 text-sm font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-white/5"
            >
              <span className={tab === t ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>
                {counts[t]} {t === "following" ? "Following" : counts[t] === 1 ? "Follower" : "Followers"}
              </span>
              {tab === t && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white" />}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto pb-[env(safe-area-inset-bottom)]">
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
                  <Link href={`/feed/u/${p.id}`} onClick={onClose} className="flex min-w-0 flex-1 items-center gap-3">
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
      </div>
    </div>
  );
}
