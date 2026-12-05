"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";
import RichText from "./RichText";
import { timeAgo } from "./time";
import { useNow } from "./useNow";

type Comment = { id: string; author: PublicUser; text: string; createdAt: string; canDelete: boolean };

export default function Comments({ postId, viewer }: { postId: string; viewer: { name: string; image: string } | null }) {
  const now = useNow();
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/posts/${postId}/comments`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setComments(d.comments))
      .catch(() => !cancelled && setComments([]));
    return () => {
      cancelled = true;
    };
  }, [postId]);

  async function send() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    const res = await fetch(`/api/feed/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setComments((c) => [...(c ?? []), data.comment]);
      setText("");
    } else setError(data.error || "Couldn't comment");
    setBusy(false);
  }

  async function remove(id: string) {
    if (!confirm("Delete this comment?")) return;
    const res = await fetch(`/api/feed/comments/${id}`, { method: "DELETE" });
    if (res.ok) setComments((c) => (c ?? []).filter((x) => x.id !== id));
  }

  return (
    <section aria-label="Comments">
      {viewer ? (
        <div className="flex gap-3 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
          <Avatar name={viewer.name} image={viewer.image} size={36} />
          <div className="min-w-0 flex-1">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              rows={1}
              maxLength={500}
              placeholder="Write a reply · mention @assistant to ask the AI"
              aria-label="Write a reply"
              className="w-full resize-none bg-transparent py-1.5 text-[15px] text-gray-900 placeholder-gray-400 focus:outline-none dark:text-zinc-100 dark:placeholder-zinc-500"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex justify-end">
              <button
                onClick={send}
                disabled={!text.trim() || busy}
                className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-40 dark:bg-white dark:text-black"
              >
                {busy ? "Replying…" : "Reply"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="border-b border-gray-100 px-4 py-4 text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
          <Link href="/login?callbackUrl=/feed" className="font-semibold text-green-700 hover:underline dark:text-green-400">Sign in</Link> to reply.
        </p>
      )}

      {comments === null ? (
        <div className="flex justify-center py-8">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      ) : comments.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-gray-400 dark:text-zinc-500">No replies yet. Start the conversation.</p>
      ) : (
        <ul>
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
              <Link href={`/feed/u/${c.author.id}`} className="shrink-0">
                <Avatar name={c.author.name} image={c.author.image} official={c.author.official} size={36} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate">
                    <Link href={`/feed/u/${c.author.id}`} className="font-semibold hover:underline">{c.author.name}</Link>{" "}
                    <AuthorBadge user={c.author} />
                    <span className="text-gray-400 dark:text-zinc-500"> · {now ? timeAgo(c.createdAt, now) : ""}</span>
                  </span>
                  {c.canDelete && (
                    <button onClick={() => remove(c.id)} className="text-xs text-gray-400 hover:text-red-600 cursor-pointer dark:text-zinc-500">
                      Delete
                    </button>
                  )}
                </div>
                <RichText text={c.text} className="mt-0.5 text-[15px] text-gray-800 dark:text-zinc-200" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
