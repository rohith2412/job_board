"use client";
/* eslint-disable @next/next/no-img-element -- company logos are stored on R2 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PublicPost } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";
import PhotoGrid from "./PhotoGrid";
import RichText from "./RichText";
import { timeAgo } from "./time";
import { useNow } from "./useNow";
import { topicOf } from "@/lib/topics";

type Props = {
  post: PublicPost;
  signedIn: boolean;
  onDeleted?: (id: string) => void;
  linkToPost?: boolean;
};

export default function PostCard({ post, signedIn, onDeleted, linkToPost = true }: Props) {
  const router = useRouter();
  const now = useNow();
  const [liked, setLiked] = useState(post.likedByMe);
  const [likes, setLikes] = useState(post.likeCount);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saved, setSaved] = useState(post.savedByMe);
  const topic = topicOf(post.topic);
  const postUrl = `/feed/post/${post.id}`;

  async function toggleLike() {
    if (!signedIn) return router.push(`/login?callbackUrl=${encodeURIComponent(postUrl)}`);
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    try {
      const res = await fetch(`/api/feed/posts/${post.id}/like`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLiked(data.liked);
      setLikes(data.likeCount);
    } catch {
      setLiked(!next);
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
    }
  }

  async function toggleSave() {
    if (!signedIn) return router.push(`/login?callbackUrl=${encodeURIComponent(postUrl)}`);
    setSaved((s) => !s);
    try {
      const res = await fetch(`/api/feed/posts/${post.id}/save`, { method: "POST" });
      if (!res.ok) throw new Error();
      setSaved((await res.json()).saved);
    } catch {
      setSaved((s) => !s);
    }
  }

  async function share() {
    const url = `${window.location.origin}${postUrl}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ url, title: `${post.author.name} on Reblet` });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  async function remove() {
    setMenu(false);
    if (!confirm(post.mine ? "Delete this post? This can't be undone." : "Remove this post as admin? This can't be undone.")) return;
    setDeleting(true);
    const res = await fetch(`/api/feed/posts/${post.id}`, { method: "DELETE" });
    if (res.ok) onDeleted?.(post.id);
    else setDeleting(false);
  }

  return (
    <article
      onClick={linkToPost ? () => router.push(postUrl) : undefined}
      className={`border-b border-gray-100 px-4 py-4 transition-colors dark:border-zinc-800 ${linkToPost ? "cursor-pointer hover:bg-gray-50/70 dark:hover:bg-[#0f1113]/50" : ""} ${deleting ? "opacity-40" : ""}`}
    >
      <div className="flex gap-3">
        <Link href={`/feed/u/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0">
          <Avatar name={post.author.name} image={post.author.image} official={post.author.official} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-sm">
              <Link
                href={`/feed/u/${post.author.id}`}
                onClick={(e) => e.stopPropagation()}
                className="truncate font-semibold text-gray-900 hover:underline dark:text-white"
              >
                {post.author.name}
              </Link>
              <AuthorBadge user={post.author} />
              <span className="text-gray-400 dark:text-zinc-500">· {now ? timeAgo(post.createdAt, now) : ""}</span>
            </div>
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setMenu((m) => !m)}
                aria-label="Post options"
                aria-expanded={menu}
                className="-mr-1.5 -mt-1 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-xl border border-gray-200 bg-white p-1 text-sm shadow-lg dark:border-zinc-800 dark:bg-[#0f1113]">
                    <button onClick={() => { setMenu(false); share(); }} className="block w-full rounded-lg px-3 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer dark:text-zinc-200 dark:hover:bg-white/10">
                      Copy link
                    </button>
                    {post.canDelete && (
                      <button onClick={remove} className="block w-full rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer dark:text-red-400 dark:hover:bg-red-950/40">
                        {post.mine ? "Delete post" : "Remove post (admin)"}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {topic && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/feed?topic=${topic.value}`);
              }}
              className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold cursor-pointer ${topic.className}`}
            >
              {topic.label}
            </button>
          )}
          {post.text && <RichText text={post.text} className="mt-1 text-[15px] leading-relaxed text-gray-800 dark:text-zinc-200" />}
          <PhotoGrid images={post.images} />

          {post.job && (
            <Link
              href={`/jobs/${post.job.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="mt-3 flex items-center gap-3 rounded-2xl border border-gray-200 p-3 transition-colors hover:border-green-300 hover:bg-green-50/50 dark:border-zinc-800 dark:hover:border-green-800 dark:hover:bg-green-950/20"
            >
              {post.job.logo ? (
                <img src={post.job.logo} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-gray-200 bg-white object-contain p-1 dark:border-zinc-700" />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-200 font-bold text-green-800">{post.job.company[0]}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{post.job.title}</span>
                <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">
                  {post.job.company} · {post.job.location}
                  {post.job.salary ? ` · ${post.job.salary}` : ""}
                </span>
              </span>
              <span className="shrink-0 rounded-full border-2 border-black bg-green-300 px-3 py-1 text-xs font-semibold text-black">View</span>
            </Link>
          )}

          <div className="mt-2.5 -ml-2 flex max-w-md items-center justify-between text-sm text-gray-500 dark:text-zinc-400" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={toggleLike}
              aria-pressed={liked}
              aria-label={liked ? "Unlike" : "Like"}
              className={`flex items-center gap-1.5 rounded-full px-2 py-1.5 transition-colors cursor-pointer ${
                liked ? "text-pink-600 dark:text-pink-400" : "hover:bg-pink-50 hover:text-pink-600 dark:hover:bg-pink-950/30 dark:hover:text-pink-400"
              }`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />
              </svg>
              <span className="tabular-nums">{likes || ""}</span>
            </button>
            <Link
              href={postUrl}
              aria-label="Comments"
              className="flex items-center gap-1.5 rounded-full px-2 py-1.5 transition-colors hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-950/30 dark:hover:text-green-400"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
              </svg>
              <span className="tabular-nums">{post.commentCount || ""}</span>
            </Link>
            <button
              onClick={toggleSave}
              aria-pressed={saved}
              aria-label={saved ? "Remove from saved" : "Save post"}
              className={`flex items-center rounded-full px-2 py-1.5 transition-colors cursor-pointer ${saved ? "text-green-600 dark:text-green-400" : "hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-500/10 dark:hover:text-green-400"}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
            </button>
            <button
              onClick={share}
              aria-label="Share"
              className="flex items-center gap-1.5 rounded-full px-2 py-1.5 transition-colors hover:bg-gray-100 hover:text-gray-800 cursor-pointer dark:hover:bg-white/10 dark:hover:text-white"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" />
              </svg>
              {copied && <span className="text-xs">Link copied</span>}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
