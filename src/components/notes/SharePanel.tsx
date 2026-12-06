"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicUser } from "@/lib/social";
import type { NoteSummary } from "@/lib/notes";
import Avatar from "@/components/feed/Avatar";
import { useNotes } from "./NotesContext";

export const shareUrl = (shareId: string) => `${typeof window === "undefined" ? "https://www.reblet.com" : window.location.origin}/n/${shareId}`;

// Share a page on the web: anyone with the link can read it (and the pages inside it), and it can be sent
// to friends on Reblet in a message.
export default function SharePanel({ note, onClose }: { note: NoteSummary; onClose: () => void }) {
  const { update, say } = useNotes();
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [friends, setFriends] = useState<PublicUser[] | null>(null);
  const [sent, setSent] = useState<Record<string, "sending" | "sent" | "failed">>({});
  const shared = Boolean(note.shareId);
  const link = note.shareId ? shareUrl(note.shareId) : "";

  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // People you can message: everyone you follow who follows you back.
  useEffect(() => {
    if (!shared) return;
    let cancelled = false;
    fetch("/api/messages", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { conversations: { user: PublicUser }[]; contacts: PublicUser[] } | null) => {
        if (cancelled || !d) return;
        setFriends([...d.conversations.map((c) => c.user), ...d.contacts].slice(0, 12));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shared]);

  async function toggle() {
    setBusy(true);
    await update(note.id, { shared: !shared });
    setBusy(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      say("Couldn't copy. Select the link and copy it instead.");
    }
  }

  async function send(friend: PublicUser) {
    setSent((s) => ({ ...s, [friend.id]: "sending" }));
    const ok = await fetch(`/api/messages/${friend.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: `${note.icon ? `${note.icon} ` : ""}${note.title || "Untitled"}\n${link}` }),
    })
      .then((r) => r.ok)
      .catch(() => false);
    setSent((s) => ({ ...s, [friend.id]: ok ? "sent" : "failed" }));
  }

  return (
    <div ref={ref} className="note-popover right-0 top-full mt-2 w-[min(380px,calc(100vw-24px))]" role="dialog" aria-label="Share">
      <div className="flex items-start gap-3 p-4">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-zinc-200" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Share to web</p>
          <p className="mt-0.5 text-xs leading-relaxed text-gray-500 dark:text-zinc-400">
            {shared ? "Anyone with the link can view this page and the pages inside it." : "Get a link anyone can open, even without a Reblet account."}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={shared}
          aria-label="Share to web"
          disabled={busy}
          onClick={toggle}
          className={`relative mt-1 h-6 w-10 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-60 ${shared ? "bg-[#1d9bf0]" : "bg-gray-300 dark:bg-zinc-600"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] ${shared ? "left-[18px]" : "left-0.5"}`} />
        </button>
      </div>

      {shared && (
        <>
          <div className="flex gap-2 px-4 pb-3">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Page link"
              className="h-9 min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 text-xs text-gray-700 outline-none dark:border-zinc-700 dark:bg-white/[0.04] dark:text-zinc-300"
            />
            <button type="button" onClick={copy} className="h-9 shrink-0 cursor-pointer rounded-full bg-gray-900 px-3 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <div className="flex gap-2 px-4 pb-4">
            <a href={link} target="_blank" rel="noopener noreferrer" className="flex h-8 flex-1 items-center justify-center rounded-full border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-white/[0.04]">
              Open page
            </a>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                type="button"
                onClick={() => navigator.share({ title: note.title || "Untitled", url: link }).catch(() => {})}
                className="flex h-8 flex-1 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-white/[0.04]"
              >
                Share…
              </button>
            )}
          </div>
          <div className="border-t border-gray-100 px-4 py-3 dark:border-zinc-800">
            <p className="text-xs font-medium text-gray-500 dark:text-zinc-400">Send to friends</p>
            {friends === null ? (
              <div className="mt-2 h-8 animate-pulse rounded bg-gray-100 dark:bg-white/[0.06]" />
            ) : friends.length ? (
              <ul className="mt-2 max-h-52 space-y-1 overflow-y-auto">
                {friends.map((f) => (
                  <li key={f.id} className="flex items-center gap-2.5">
                    <Avatar name={f.name} image={f.image} size={28} official={f.official} />
                    <span className="min-w-0 flex-1 truncate text-sm text-gray-800 dark:text-zinc-200">{f.name}</span>
                    <button
                      type="button"
                      disabled={sent[f.id] === "sending" || sent[f.id] === "sent"}
                      onClick={() => send(f)}
                      className={`h-7 shrink-0 cursor-pointer rounded-full px-3 text-xs font-semibold disabled:cursor-default ${
                        sent[f.id] === "sent"
                          ? "text-gray-500 dark:text-zinc-400"
                          : sent[f.id] === "failed"
                            ? "border border-red-300 text-red-600 dark:border-red-500/40 dark:text-red-400"
                            : "border border-gray-200 text-gray-900 hover:bg-gray-50 dark:border-zinc-700 dark:text-white dark:hover:bg-white/[0.06]"
                      }`}
                    >
                      {sent[f.id] === "sent" ? "Sent" : sent[f.id] === "sending" ? "Sending…" : sent[f.id] === "failed" ? "Retry" : "Send"}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1.5 text-xs text-gray-400 dark:text-zinc-500">People who follow you back on Reblet show up here.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
