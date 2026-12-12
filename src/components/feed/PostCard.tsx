"use client";
/* eslint-disable @next/next/no-img-element -- company logos are stored on R2 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";
import PhotoGrid from "./PhotoGrid";
import RichText from "./RichText";
import YouTubeEmbed from "./YouTubeEmbed";
import LinkPreview from "./LinkPreview";
import { firstPreviewLink } from "@/lib/links";
import { firstYouTubeVideo, withoutVideoLink } from "@/lib/youtube";
import { timeAgo } from "./time";
import { useNow } from "./useNow";
import { trackImpression } from "./track";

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
  // Editing: the author can change the text; everyone then sees "(edited)".
  const [text, setText] = useState(post.text);
  const [editedAt, setEditedAt] = useState(post.editedAt);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const postUrl = `/feed/post/${post.id}`;
  const video = firstYouTubeVideo(text);
  // The video's link is hidden from the text; the player under it stands for the link.
  const shownText = video ? withoutVideoLink(text, video.raw) : text;
  // A link preview only when the post has no photos, video or job of its own.
  const previewLink = !video && !post.images.length && !post.job ? firstPreviewLink(text) : null;
  const card = useRef<HTMLElement>(null);

  // An impression: at least half the post was on screen for a moment. Your own posts don't count.
  useEffect(() => {
    const el = card.current;
    if (!el || !linkToPost || post.mine) return;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(wait);
        if (entry.isIntersecting) {
          wait = setTimeout(() => {
            trackImpression(post.id);
            io.disconnect();
          }, 600);
        }
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => {
      clearTimeout(wait);
      io.disconnect();
    };
  }, [post.id, post.mine, linkToPost]);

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

  function startEdit() {
    setMenu(false);
    setDraft(text);
    setEditError("");
    setEditing(true);
  }

  async function saveEdit() {
    if (savingEdit) return;
    const next = draft.trim();
    if (next === text) return setEditing(false);
    if (!next && !post.images.length) return setEditError("A post needs text or a photo.");
    setSavingEdit(true);
    setEditError("");
    try {
      const res = await fetch(`/api/feed/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Couldn't save. Try again.");
      setText(data.post.text);
      setEditedAt(data.post.editedAt);
      setEditing(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Couldn't save. Try again.");
    }
    setSavingEdit(false);
  }

  async function remove() {
    setMenu(false);
    if (!confirm(post.mine ? "Delete this post? This can't be undone." : "Remove this post as admin? This can't be undone.")) return;
    setDeleting(true);
    const res = await fetch(`/api/feed/posts/${post.id}`, { method: "DELETE" });
    if (res.ok) onDeleted?.(post.id);
    else setDeleting(false);
  }

  const iconBtn = "group/btn flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer";

  return (
    <article
      ref={card}
      onClick={linkToPost && !editing ? () => router.push(postUrl) : undefined}
      // The card isn't a link, so Next doesn't prefetch it: start as soon as a finger or pointer lands on it, so the
      // post page's loading skeleton (feed/post/[id]/loading.tsx) shows the moment it's tapped.
      onPointerEnter={linkToPost ? () => router.prefetch(postUrl) : undefined}
      onFocus={linkToPost ? () => router.prefetch(postUrl) : undefined}
      className={`transition-all duration-200 ${
        linkToPost
          ? "cursor-pointer rounded-2xl border border-gray-200 bg-white px-4 pt-4 pb-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-gray-300 hover:shadow-[0_10px_30px_-12px_rgba(15,23,42,0.18)] dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 dark:hover:bg-zinc-900 dark:hover:shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)]"
          : "border-b border-gray-100 px-4 pt-4 pb-1.5 dark:border-zinc-800"
      } ${deleting ? "opacity-40" : ""}`}
    >
      <div className="flex items-start gap-3">
        <Link href={`/feed/u/${post.author.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 rounded-full ring-2 ring-white transition-opacity hover:opacity-90 dark:ring-zinc-900">
          <Avatar name={post.author.name} image={post.author.image} official={post.author.official} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <Link
              href={`/feed/u/${post.author.id}`}
              onClick={(e) => e.stopPropagation()}
              className="truncate text-[15px] font-bold text-gray-900 hover:underline dark:text-white"
            >
              {post.author.name}
            </Link>
            <AuthorBadge user={post.author} />
            {post.community?.byAdmin && (
              <span title={`Admin of ${post.community.name}`} className="rounded-full bg-gray-900 px-1.5 py-px text-[10px] font-bold text-white dark:bg-white dark:text-black">
                Admin
              </span>
            )}
          </div>
          <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-gray-500 dark:text-zinc-400">
            <time dateTime={post.createdAt}>{now ? timeAgo(post.createdAt, now) : ""}</time>
            {post.community && (
              <>
                <span aria-hidden="true">·</span>
                <Link href={`/feed/c/${post.community.slug}`} onClick={(e) => e.stopPropagation()} className="truncate font-medium text-gray-700 hover:underline dark:text-zinc-300">
                  {post.community.name}
                </Link>
              </>
            )}
            {editedAt && (
              <span title={`Edited ${new Date(editedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`}>
                (edited)
              </span>
            )}
          </div>
        </div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenu((m) => !m)}
            aria-label="Post options"
            aria-expanded={menu}
            className="-mr-2 -mt-1 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 cursor-pointer dark:text-zinc-500 dark:hover:bg-white/10 dark:hover:text-zinc-200"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
              <div className="absolute right-0 top-full z-20 mt-1 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white p-1 text-sm shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
                <button onClick={() => { setMenu(false); share(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer dark:text-zinc-200 dark:hover:bg-white/10">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>
                  Copy link
                </button>
                {post.mine && (
                  <button onClick={startEdit} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-gray-700 hover:bg-gray-50 cursor-pointer dark:text-zinc-200 dark:hover:bg-white/10">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z" /></svg>
                    Edit post
                  </button>
                )}
                {post.canDelete && (
                  <button onClick={remove} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50 cursor-pointer dark:text-red-400 dark:hover:bg-red-950/40">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /></svg>
                    {post.mine ? "Delete post" : "Remove post (admin)"}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="mt-3" onClick={(e) => e.stopPropagation()}>
          <textarea
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 400)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditing(false);
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveEdit();
            }}
            ref={(el) => {
              if (el && document.activeElement !== el && !el.dataset.ready) {
                el.dataset.ready = "1";
                el.style.height = `${Math.min(el.scrollHeight, 400)}px`;
                el.focus();
                el.setSelectionRange(el.value.length, el.value.length);
              }
            }}
            maxLength={2000}
            aria-label="Edit post"
            className="block w-full resize-none rounded-xl border border-gray-300 bg-white px-3 py-2 text-[15.5px] leading-[1.6] text-gray-900 focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-500 dark:focus:ring-white/10"
          />
          {editError && <p role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">{editError}</p>}
          <div className="mt-2 flex items-center justify-end gap-2">
            <span className="mr-auto text-xs tabular-nums text-gray-400 dark:text-zinc-500">{draft.length}/2000</span>
            <button
              onClick={() => setEditing(false)}
              className="rounded-full px-4 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer dark:text-zinc-300 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              onClick={saveEdit}
              disabled={savingEdit}
              className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-bold text-white hover:bg-black cursor-pointer disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              {savingEdit ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        shownText && <RichText text={shownText} className="mt-3 text-[15.5px] leading-[1.6] text-gray-900 dark:text-zinc-100" />
      )}
      <PhotoGrid images={post.images} />
      {!editing && video && <YouTubeEmbed video={video} />}
      {!editing && previewLink && <LinkPreview key={previewLink} postId={post.id} href={previewLink} />}

      {post.job && (
        <Link
          href={`/jobs/${post.job.slug}`}
          onClick={(e) => e.stopPropagation()}
          className="mt-3 flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/80 p-3 transition-colors hover:border-gray-300 hover:bg-gray-100/80 dark:border-zinc-800 dark:bg-white/[0.03] dark:hover:border-zinc-700 dark:hover:bg-white/[0.06]"
        >
          {post.job.logo ? (
            <img src={post.job.logo} alt="" className="h-11 w-11 shrink-0 rounded-xl border border-gray-200 bg-white object-contain p-1 dark:border-zinc-700" />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-200 font-bold text-gray-700 dark:bg-zinc-800 dark:text-zinc-200">{post.job.company[0]}</span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{post.job.title}</span>
            <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">
              {post.job.company} · {post.job.location}
              {post.job.salary ? ` · ${post.job.salary}` : ""}
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-gray-900 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black">View</span>
        </Link>
      )}

      <div
        className="mt-3 -mx-2 grid grid-cols-4 border-t border-gray-100 pt-1 text-gray-500 dark:border-zinc-800 dark:text-zinc-400"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={toggleLike}
          aria-pressed={liked}
          aria-label={liked ? "Unlike" : "Like"}
          className={`${iconBtn} ${liked ? "text-pink-600 dark:text-pink-400" : "hover:bg-pink-50 hover:text-pink-600 dark:hover:bg-pink-500/10 dark:hover:text-pink-400"}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className={`transition-transform duration-200 group-active/btn:scale-75 ${liked ? "scale-110" : ""}`}>
            <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />
          </svg>
          <span className="tabular-nums">{likes > 0 ? likes : <span className="hidden sm:inline">Like</span>}</span>
        </button>
        <Link
          href={postUrl}
          aria-label="Comments"
          className={`${iconBtn} hover:bg-[#1d9bf0]/10 hover:text-[#1d9bf0]`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" />
          </svg>
          <span className="tabular-nums">{post.commentCount > 0 ? post.commentCount : <span className="hidden sm:inline">Comment</span>}</span>
        </Link>
        <button
          onClick={toggleSave}
          aria-pressed={saved}
          aria-label={saved ? "Remove from saved" : "Save post"}
          className={`${iconBtn} ${saved ? "text-[#1d9bf0]" : "hover:bg-[#1d9bf0]/10 hover:text-[#1d9bf0]"}`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" className="transition-transform duration-200 group-active/btn:scale-75">
            <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
          </svg>
          <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
        </button>
        <button
          onClick={share}
          aria-label="Share"
          className={`${iconBtn} hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-white/10 dark:hover:text-white`}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" />
          </svg>
          <span className="hidden sm:inline">{copied ? "Copied" : "Share"}</span>
          {copied && <span className="sm:hidden text-xs">Copied</span>}
        </button>
      </div>
    </article>
  );
}
