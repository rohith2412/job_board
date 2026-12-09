"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { redditSubmitUrl, rulesUrl } from "@/lib/reddit-links";

const ADMIN_EMAIL = "rohithra75@gmail.com";

type Draft = { _id: string; subreddit: string; title: string; body: string; status: string; ref: string; createdAt: string; postedAt?: string };

const button =
  "inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default disabled:opacity-50";

function timeAgo(date: string) {
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// One draft: edit it if needed, open Reddit's post form with it filled in, then mark it posted or delete it.
function DraftCard({ draft, onChange }: { draft: Draft; onChange: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const edited = title !== draft.title || body !== draft.body;

  async function patch(update: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/reddit-drafts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: draft._id, ...update }) });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || "Couldn't save");
      return false;
    }
    onChange();
    return true;
  }

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <a href={`https://www.reddit.com/r/${draft.subreddit}`} target="_blank" rel="noopener noreferrer" className="font-bold text-orange-600 hover:underline dark:text-orange-400">
          r/{draft.subreddit}
        </a>
        <a href={rulesUrl(draft.subreddit)} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:underline dark:text-zinc-400">
          Check the rules
        </a>
        <span className="ml-auto text-xs text-gray-400 dark:text-zinc-500">
          {draft.ref === "ai" ? "Written by AI" : "Hand-written"} · {timeAgo(draft.createdAt)}
        </span>
      </div>

      <label className="mt-3 block text-xs font-medium text-gray-500 dark:text-zinc-400" htmlFor={`title-${draft._id}`}>
        Title
      </label>
      <input
        id={`title-${draft._id}`}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[15px] font-semibold text-gray-900 outline-none focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />
      <label className="mt-3 block text-xs font-medium text-gray-500 dark:text-zinc-400" htmlFor={`body-${draft._id}`}>
        Text ({body.length.toLocaleString()} characters)
      </label>
      <textarea
        id={`body-${draft._id}`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={12}
        className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 font-mono text-[13px] leading-relaxed text-gray-800 outline-none focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200"
      />

      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a
          href={redditSubmitUrl({ subreddit: draft.subreddit, title, body })}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setOpened(true)}
          className={`${button} bg-orange-600 text-white hover:bg-orange-700`}
        >
          Post on Reddit
        </a>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(`${title}\n\n${body}`).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          })}
          className={`${button} border border-gray-200 text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/5`}
        >
          {copied ? "Copied" : "Copy"}
        </button>
        {edited && (
          <button type="button" disabled={busy} onClick={() => patch({ title, body })} className={`${button} border border-gray-200 text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/5`}>
            Save edits
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (confirm("Delete this draft?")) patch({ status: "dismissed" });
          }}
          className={`${button} ml-auto text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10`}
        >
          Delete
        </button>
      </div>

      {opened && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-sm text-green-900 dark:bg-green-500/10 dark:text-green-200">
          <span>Posted it on Reddit?</span>
          <button type="button" disabled={busy} onClick={() => patch({ status: "posted", ...(edited ? { title, body } : {}) })} className={`${button} h-8 bg-green-600 text-white hover:bg-green-700`}>
            Mark as posted
          </button>
          <span className="text-xs text-green-800/70 dark:text-green-200/60">If the text didn&apos;t fill in on Reddit, use Copy and paste it.</span>
        </div>
      )}
    </article>
  );
}

// Reddit drafts waiting for review. A new one is written every hour while fewer than five are waiting; nothing
// is posted until the admin sends it from Reddit's own form.
export default function RedditDraftsPage() {
  const { data: session, status } = useSession();
  const [data, setData] = useState<{ waiting: number; drafts: Draft[]; posted: Draft[] } | null>(null);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const isAdmin = session?.user?.email === ADMIN_EMAIL;

  const load = useCallback(() => {
    fetch("/api/admin/reddit-drafts", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setData(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  async function writeNow() {
    setWriting(true);
    setNote("");
    const res = await fetch("/api/admin/reddit-drafts", { method: "POST" });
    const d = await res.json().catch(() => ({}));
    setWriting(false);
    setNote(d.error || (d.added ? "New draft added." : d.reason ? `No new draft: ${d.reason}.` : ""));
    load();
  }

  if (status === "loading") return <main className="min-h-screen bg-gray-50 dark:bg-[#0f1113]" />;
  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-center dark:bg-[#0f1113]">
        <p className="text-sm text-gray-500 dark:text-zinc-400">This page is for the Reblet admin.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-[#0f1113]">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-900 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              aria-label="Back to admin"
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-lg font-bold leading-tight text-gray-900 dark:text-zinc-100">Reddit drafts</h1>
              <p className="text-xs text-gray-500 dark:text-zinc-400">A new draft every hour. Check it, tap Post on Reddit, send it there.</p>
            </div>
          </div>
          <button type="button" disabled={writing} onClick={writeNow} className={`${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`}>
            {writing ? "Writing…" : "Write one now"}
          </button>
        </header>

        <div className="space-y-4 px-4 py-5 sm:px-6">
          {note && <p className="text-sm text-gray-600 dark:text-zinc-300">{note}</p>}
          <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            Post one or two a day at most, in different subreddits, and check each subreddit&apos;s rules on self-promotion first. Many posts with the same link in a short time can get the account or reblet.com flagged as spam.
          </p>

          {!data ? (
            <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          ) : data.drafts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
              No drafts waiting. A new one is written every hour, or tap Write one now.
            </p>
          ) : (
            data.drafts.map((d) => <DraftCard key={d._id} draft={d} onChange={load} />)
          )}

          {data && data.posted.length > 0 && (
            <section className="pt-4">
              <h2 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Posted</h2>
              <ul className="mt-2 divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                {data.posted.map((d) => (
                  <li key={d._id} className="flex items-baseline gap-3 px-4 py-3 text-sm">
                    <span className="shrink-0 font-semibold text-orange-600 dark:text-orange-400">r/{d.subreddit}</span>
                    <span className="min-w-0 flex-1 truncate text-gray-800 dark:text-zinc-200">{d.title}</span>
                    {d.postedAt && <span className="shrink-0 text-xs text-gray-400 dark:text-zinc-500">{timeAgo(d.postedAt)}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
