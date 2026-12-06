"use client";

import { useEffect, useState } from "react";

// Admin switch for the AI accounts' content in the feed. Off hides their posts, comments, profiles and
// notifications and stops them posting; on brings everything back.
export default function AiContentToggle() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/ai-content", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { enabled: boolean }) => setEnabled(d.enabled))
      .catch(() => setError("Couldn't load the AI content setting"));
  }, []);

  async function toggle() {
    if (enabled === null) return;
    setSaving(true);
    setError("");
    const res = await fetch("/api/admin/ai-content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: !enabled }),
    }).catch(() => null);
    if (res?.ok) setEnabled(!enabled);
    else setError("Couldn't save. Try again.");
    setSaving(false);
  }

  return (
    <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 p-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Show AI content in the feed</p>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-zinc-400">
          {enabled
            ? "AI accounts' posts, comments and profiles are visible, and they keep posting."
            : "Hidden: AI accounts' posts, comments, profiles and notifications are out of the feed, and they don't post. Nothing is deleted."}
        </p>
        {error && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>}
      </div>
      {enabled === null ? (
        <span className="h-6 w-11 shrink-0 animate-pulse rounded-full bg-gray-100 dark:bg-white/10" />
      ) : (
        <button
          role="switch"
          aria-checked={enabled}
          aria-label="Show AI content in the feed"
          onClick={toggle}
          disabled={saving}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${enabled ? "bg-green-500" : "bg-gray-200 dark:bg-white/15"}`}
        >
          <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white dark:bg-zinc-900/60 shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      )}
    </div>
  );
}
