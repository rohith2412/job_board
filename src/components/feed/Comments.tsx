"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";
import RichText from "./RichText";
import { timeAgo } from "./time";
import { useNow } from "./useNow";
import { askToSignIn } from "@/components/feed/SignInPrompt";

type Comment = {
  id: string;
  parentId: string | null;
  author: PublicUser;
  text: string;
  createdAt: string;
  canDelete: boolean;
  mine: boolean;
  likeCount: number;
  likedByMe: boolean;
};

type Viewer = { name: string; image: string } | null;

// `initial` is the server-rendered thread; without it the comments are fetched on mount.
export default function Comments({ postId, viewer, initial }: { postId: string; viewer: Viewer; initial?: Comment[] }) {
  const [comments, setComments] = useState<Comment[] | null>(initial ?? null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    fetch(`/api/feed/posts/${postId}/comments`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setComments(d.comments))
      .catch(() => !cancelled && setComments([]));
    return () => {
      cancelled = true;
    };
  }, [postId, initial]);

  async function send(text: string, parentId: string | null) {
    const res = await fetch(`/api/feed/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, ...(parentId ? { parentId } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Couldn't post your reply");
    setComments((c) => [...(c ?? []), data.comment]);
  }

  async function remove(c: Comment) {
    if (!confirm(c.mine ? "Delete your comment? Replies to it are removed too." : "Remove this comment as admin? Replies to it are removed too.")) return;
    const res = await fetch(`/api/feed/comments/${c.id}`, { method: "DELETE" });
    if (res.ok) setComments((all) => (all ?? []).filter((x) => x.id !== c.id && x.parentId !== c.id));
  }

  const top = (comments ?? []).filter((c) => !c.parentId);
  const repliesOf = (id: string) => (comments ?? []).filter((c) => c.parentId === id);

  return (
    <section aria-label="Comments">
      {viewer ? (
        <div className="border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
          <ReplyBox viewer={viewer} placeholder="Add a comment…" hint="Mention @assistant to ask the AI" onSend={(t) => send(t, null)} />
        </div>
      ) : (
        <p className="border-b border-gray-100 px-4 py-4 text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
          <button type="button" onClick={askToSignIn} className="font-semibold text-[#1d9bf0] hover:underline cursor-pointer">Sign in</button> to comment.
        </p>
      )}

      {comments === null ? (
        <div className="flex justify-center py-8">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      ) : top.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-gray-400 dark:text-zinc-500">No comments yet. Start the conversation.</p>
      ) : (
        <ul>
          {top.map((c) => {
            const replies = repliesOf(c.id);
            const replyingHere = replyTo && (replyTo.id === c.id || replyTo.parentId === c.id);
            return (
              <li key={c.id} className="border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
                <CommentRow comment={c} size={36} canReply={Boolean(viewer)} onReply={() => setReplyTo(c)} onRemove={() => remove(c)} />
                {(replies.length > 0 || replyingHere) && (
                  <ul className="ml-12 mt-2 flex flex-col gap-3 border-l-2 border-gray-100 pl-3 dark:border-zinc-800">
                    {replies.map((r) => (
                      <li key={r.id}>
                        <CommentRow comment={r} size={28} canReply={Boolean(viewer)} onReply={() => setReplyTo(r)} onRemove={() => remove(r)} />
                      </li>
                    ))}
                    {replyingHere && viewer && (
                      <li>
                        <ReplyBox
                          key={replyTo.id}
                          viewer={viewer}
                          size={28}
                          autoFocus
                          initial={replyTo.mine ? "" : `@${replyTo.author.name.split(" ")[0]} `}
                          placeholder={`Reply to ${replyTo.author.name}`}
                          onCancel={() => setReplyTo(null)}
                          onSend={async (t) => {
                            await send(t, replyTo.id);
                            setReplyTo(null);
                          }}
                        />
                      </li>
                    )}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function CommentRow({
  comment: c,
  size,
  canReply,
  onReply,
  onRemove,
}: {
  comment: Comment;
  size: number;
  canReply: boolean;
  onReply: () => void;
  onRemove: () => void;
}) {
  const now = useNow();
  const [liked, setLiked] = useState(c.likedByMe);
  const [likes, setLikes] = useState(c.likeCount);

  async function toggleLike() {
    if (!canReply) return;
    const next = !liked;
    setLiked(next);
    setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    try {
      const res = await fetch(`/api/feed/comments/${c.id}/like`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLiked(data.liked);
      setLikes(data.likeCount);
    } catch {
      setLiked(!next);
      setLikes((n) => Math.max(0, n + (next ? -1 : 1)));
    }
  }

  return (
    <div className="flex gap-3">
      <Link href={`/feed/u/${c.author.id}`} className="shrink-0">
        <Avatar name={c.author.name} image={c.author.image} official={c.author.official} size={size} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="text-sm">
          <Link href={`/feed/u/${c.author.id}`} className="font-semibold hover:underline">{c.author.name}</Link>{" "}
          <AuthorBadge user={c.author} />
          <span className="text-gray-400 dark:text-zinc-500"> · {now ? timeAgo(c.createdAt, now) : ""}</span>
        </div>
        <RichText text={c.text} className="mt-0.5 text-[15px] text-gray-800 dark:text-zinc-200" />
        <div className="mt-1 flex items-center gap-4 text-xs font-medium text-gray-400 dark:text-zinc-500">
          <button
            onClick={toggleLike}
            disabled={!canReply}
            aria-pressed={liked}
            aria-label={liked ? "Unlike comment" : "Like comment"}
            className={`flex items-center gap-1 cursor-pointer disabled:cursor-default ${liked ? "text-pink-600 dark:text-pink-400" : "hover:text-pink-600 dark:hover:text-pink-400"}`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z" />
            </svg>
            {likes > 0 && <span className="tabular-nums">{likes}</span>}
          </button>
          {canReply && (
            <button onClick={onReply} className="hover:text-[#1d9bf0] cursor-pointer">
              Reply
            </button>
          )}
          {c.canDelete && (
            <button
              onClick={onRemove}
              title={c.mine ? "Delete your comment" : "You can remove this because you're the admin"}
              className="hover:text-red-600 cursor-pointer"
            >
              {c.mine ? "Delete" : "Remove (admin)"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReplyBox({
  viewer,
  placeholder,
  onSend,
  onCancel,
  initial = "",
  size = 36,
  autoFocus = false,
  hint,
}: {
  viewer: NonNullable<Viewer>;
  placeholder: string;
  onSend: (text: string) => Promise<void>;
  onCancel?: () => void;
  initial?: string;
  size?: number;
  autoFocus?: boolean;
  hint?: string;
}) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!autoFocus || !area.current) return;
    area.current.focus();
    area.current.setSelectionRange(area.current.value.length, area.current.value.length);
  }, [autoFocus]);

  async function submit() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSend(text.trim());
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post your reply");
    }
    setBusy(false);
  }

  return (
    <div className="flex gap-3">
      <Avatar name={viewer.name} image={viewer.image} size={size} />
      <div className="min-w-0 flex-1">
        <textarea
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
            if (e.key === "Escape") onCancel?.();
          }}
          rows={1}
          maxLength={500}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full resize-none bg-transparent py-1.5 text-[15px] text-gray-900 placeholder-gray-400 focus:outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex items-center justify-end gap-2">
          {hint && <span className="mr-auto text-xs text-gray-400 dark:text-zinc-500">{hint}</span>}
          {onCancel && (
            <button onClick={onCancel} className="rounded-full px-3 py-1.5 text-sm font-medium text-gray-500 hover:text-gray-800 cursor-pointer dark:text-zinc-400 dark:hover:text-white">
              Cancel
            </button>
          )}
          <button
            onClick={submit}
            disabled={!text.trim() || busy}
            className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-40 dark:bg-white dark:text-black"
          >
            {busy ? "Posting…" : onCancel ? "Reply" : "Comment"}
          </button>
        </div>
      </div>
    </div>
  );
}
