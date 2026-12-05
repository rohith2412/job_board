"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "@/components/feed/Avatar";
import AuthorBadge from "@/components/feed/AuthorBadge";
import { timeAgo } from "@/components/feed/time";
import { useNow } from "@/components/feed/useNow";

type Item = {
  id: string;
  type: "like_post" | "like_comment" | "comment" | "reply" | "follow";
  actor: PublicUser;
  postId: string | null;
  postText: string;
  commentText: string;
  read: boolean;
  createdAt: string;
};

const VERB: Record<Item["type"], string> = {
  like_post: "liked your post",
  like_comment: "liked your comment",
  comment: "commented on your post",
  reply: "replied to your comment",
  follow: "followed you",
};

const ICON: Record<Item["type"], { color: string; path: string }> = {
  like_post: { color: "text-pink-500", path: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" },
  like_comment: { color: "text-pink-500", path: "M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" },
  comment: { color: "text-green-500", path: "M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" },
  reply: { color: "text-green-500", path: "M9 17l-5-5 5-5M4 12h11a5 5 0 015 5v2" },
  follow: { color: "text-sky-500", path: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM19 8v6M22 11h-6" },
};

export default function NotificationsPage() {
  const { status } = useSession();
  const now = useNow();
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(async (d) => {
        if (cancelled) return;
        setItems(d.notifications);
        if (d.unread) {
          await fetch("/api/notifications", { method: "POST" });
          window.dispatchEvent(new Event("rb-notifications-read"));
        }
      })
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [status]);

  return (
    <main className="min-h-screen w-full">
      <div className="sticky top-[57px] z-30 border-b border-gray-100 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0f1113]/90">
        <h1 className="text-lg font-bold">Notifications</h1>
      </div>
      {status === "unauthenticated" && (
        <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">
          <Link href="/login?callbackUrl=/notifications" className="font-semibold text-green-700 hover:underline dark:text-green-400">Sign in</Link> to see your notifications.
        </p>
      )}
      {status === "authenticated" && items === null && (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      )}
      {items?.length === 0 && (
        <div className="px-6 py-16 text-center">
          <p className="font-semibold">Nothing yet</p>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Likes, comments, replies and new followers show up here.</p>
        </div>
      )}
      <ul>
        {items?.map((n) => {
          const href = n.type === "follow" ? `/feed/u/${n.actor.id}` : n.postId ? `/feed/post/${n.postId}` : "/feed";
          const icon = ICON[n.type];
          return (
            <li key={n.id}>
              <Link
                href={href}
                className={`flex gap-3 border-b border-gray-100 px-4 py-3 transition-colors hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-white/5 ${n.read ? "" : "bg-green-50/60 dark:bg-green-500/5"}`}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill={n.type.startsWith("like") ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`mt-1 shrink-0 ${icon.color}`} aria-hidden="true">
                  <path d={icon.path} />
                </svg>
                <div className="min-w-0 flex-1">
                  <Avatar name={n.actor.name} image={n.actor.image} official={n.actor.official} size={32} />
                  <p className="mt-1.5 text-[15px]">
                    <span className="font-semibold">{n.actor.name}</span> <AuthorBadge user={n.actor} /> {VERB[n.type]}
                    <span className="text-gray-400 dark:text-zinc-500"> · {now ? timeAgo(n.createdAt, now) : ""}</span>
                  </p>
                  {n.commentText && <p className="mt-1 line-clamp-2 text-[15px] text-gray-700 dark:text-zinc-300">{n.commentText}</p>}
                  {!n.commentText && n.postText && <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-zinc-400">{n.postText}</p>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
