"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  // The purchase to manage; without it the signed-in user's current featured profile is used.
  sessionId?: string;
  hidden: boolean;
  onHiddenChange?: (hidden: boolean) => void;
  onRemoved?: () => void;
  className?: string;
};

// Hide/show and remove buttons for the owner of a paid featured profile. Without callbacks the page is refreshed.
export default function FeaturedManageControls({ sessionId, hidden, onHiddenChange, onRemoved, className = "" }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");

  async function send(method: "PATCH" | "DELETE", body: Record<string, unknown>) {
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/featured-student/manage", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, ...body }),
    }).catch(() => null);
    setBusy(false);
    return Boolean(res?.ok);
  }

  async function toggleHidden() {
    const next = !hidden;
    if (!(await send("PATCH", { hidden: next }))) return setMessage("Couldn't update your profile. Try again.");
    if (onHiddenChange) onHiddenChange(next);
    else router.refresh();
  }

  async function remove() {
    if (!(await send("DELETE", {}))) return setMessage("Couldn't remove your profile. Try again.");
    setConfirming(false);
    if (onRemoved) onRemoved();
    else router.refresh();
  }

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {confirming ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-left text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <span className="min-w-0 flex-1">
            Remove your featured profile for good? Your details and photo are deleted, it can&apos;t be undone, and your
            payment isn&apos;t refunded.
          </span>
          <button
            onClick={remove}
            disabled={busy}
            className="rounded-full bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
          >
            {busy ? "Removing…" : "Yes, remove"}
          </button>
          <button
            onClick={() => setConfirming(false)}
            disabled={busy}
            className="rounded-full px-3 py-1.5 font-semibold hover:bg-red-100 cursor-pointer disabled:opacity-50 dark:hover:bg-red-500/10"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            onClick={toggleHidden}
            disabled={busy}
            className="rounded-full border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            {hidden ? "Show my profile again" : "Hide from recruiters"}
          </button>
          <button
            onClick={() => setConfirming(true)}
            disabled={busy}
            className="rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50 dark:hover:bg-red-500/10 dark:text-red-400"
          >
            Remove profile
          </button>
        </div>
      )}
      {message && <p className="text-xs text-gray-500 dark:text-zinc-400">{message}</p>}
    </div>
  );
}
