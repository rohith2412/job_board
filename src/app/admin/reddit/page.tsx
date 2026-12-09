"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { accountAgeDays, eligibility, redditSubmitUrl, rulesUrl, type AccountStats, type Eligibility, type SubRequirement } from "@/lib/reddit-links";

const ADMIN_EMAIL = "rohithra75@gmail.com";

type Draft = { _id: string; subreddit: string; title: string; body: string; status: string; ref: string; createdAt: string; postedAt?: string };
type Data = { waiting: number; drafts: Draft[]; posted: Draft[]; account: AccountStats; saved: SubRequirement[]; requirements: SubRequirement[] };

const BADGE: Record<Eligibility["state"], string> = {
  ready: "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300",
  unknown: "bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-zinc-300",
  "not-yet": "bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300",
  "ask-mods": "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200",
  "no-promo": "bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300",
  "no-stats": "bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200",
};

async function sendJSON(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Couldn't save");
  return data;
}

const input =
  "rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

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
function DraftCard({ draft, status, onChange }: { draft: Draft; status: Eligibility; onChange: () => void }) {
  const [title, setTitle] = useState(draft.title);
  const [body, setBody] = useState(draft.body);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [botMessage, setBotMessage] = useState("");
  const edited = title !== draft.title || body !== draft.body;

  async function saveBlocked() {
    if (!botMessage.trim()) return;
    setBusy(true);
    setError("");
    try {
      await sendJSON("/api/admin/reddit-account", "POST", { subreddit: draft.subreddit, message: botMessage });
      setBlockedOpen(false);
      setBotMessage("");
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    }
    setBusy(false);
  }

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
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[status.state]}`}>{status.label}</span>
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
        {status.postable && (
          <a
            href={redditSubmitUrl({ subreddit: draft.subreddit, title, body })}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpened(true)}
            className={`${button} bg-orange-600 text-white hover:bg-orange-700`}
          >
            Post on Reddit
          </a>
        )}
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
        {status.postable && (
          <button
            type="button"
            onClick={() => setBlockedOpen((o) => !o)}
            className={`${button} border border-gray-200 text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/5`}
          >
            Blocked?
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

      {blockedOpen && (
        <div className="mt-3 rounded-xl border border-gray-200 p-3 dark:border-zinc-700">
          <label htmlFor={`bot-${draft._id}`} className="text-sm font-medium text-gray-800 dark:text-zinc-200">
            Paste the message Reddit or the subreddit&apos;s bot showed you
          </label>
          <textarea id={`bot-${draft._id}`} value={botMessage} onChange={(e) => setBotMessage(e.target.value)} rows={4} className={`${input} mt-2 w-full`} />
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            The karma or account age it asks for is saved for r/{draft.subreddit}. If it names no limit, the subreddit is marked &quot;ask the mods first&quot;.
          </p>
          <button type="button" disabled={busy || !botMessage.trim()} onClick={saveBlocked} className={`${button} mt-2 bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`}>
            Save
          </button>
        </div>
      )}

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

const ORDER: Eligibility["state"][] = ["ready", "unknown", "no-stats", "not-yet", "ask-mods", "no-promo"];

// Drafts you can post now first; drafts for subreddits you can't post in yet are held back in their own section.
function DraftLists({ data, onChange }: { data: Data; onChange: () => void }) {
  const rows = data.drafts
    .map((d) => ({ d, status: eligibility(d.subreddit, data.account, data.requirements) }))
    .sort((a, b) => ORDER.indexOf(a.status.state) - ORDER.indexOf(b.status.state));
  const ready = rows.filter((r) => r.status.postable);
  const held = rows.filter((r) => !r.status.postable);
  return (
    <>
      {/* Keyed so the fields show the saved stats again whenever they change. */}
      <AccountCard key={String(data.account.statsUpdatedAt ?? "none")} account={data.account} onChange={onChange} />
      {ready.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gray-200 px-4 py-10 text-center text-sm text-gray-500 dark:border-zinc-800 dark:text-zinc-400">
          No drafts you can post right now. A new one is written every hour for subreddits you can post in, or tap Write one now.
        </p>
      ) : (
        ready.map(({ d, status }) => <DraftCard key={d._id} draft={d} status={status} onChange={onChange} />)
      )}
      {held.length > 0 && (
        <details className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <summary className="cursor-pointer text-sm font-semibold text-gray-900 dark:text-zinc-100">
            Held back until you&apos;re eligible ({held.length})
          </summary>
          <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">These move up with a Post button once your stats meet the subreddit&apos;s limits.</p>
          <div className="mt-3 space-y-4">
            {held.map(({ d, status }) => <DraftCard key={d._id} draft={d} status={status} onChange={onChange} />)}
          </div>
        </details>
      )}
      <RequirementsCard data={data} onChange={onChange} />
    </>
  );
}

const olderThanAWeek = (date: Date | null) => !date || Date.now() - date.getTime() > 7 * 86_400_000;

// The admin's Reddit stats, typed in by hand: comment karma and account age.
function AccountCard({ account, onChange }: { account: AccountStats; onChange: () => void }) {
  const age = accountAgeDays(account);
  const [karma, setKarma] = useState(account.commentKarma?.toString() ?? "");
  const [months, setMonths] = useState(age === undefined ? "" : String(Math.round(age / 30)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const updated = account.statsUpdatedAt ? new Date(account.statsUpdatedAt) : null;
  const stale = olderThanAWeek(updated);

  async function save() {
    setBusy(true);
    setError("");
    try {
      await sendJSON("/api/admin/reddit-account", "PUT", { commentKarma: Number(karma), accountAgeMonths: Number(months) });
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    }
    setBusy(false);
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
      <h2 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Your Reddit account</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
        From your Reddit profile. Comment karma is under Karma, then Comment karma. {updated ? `Updated ${timeAgo(updated.toISOString())}.` : "Not added yet."}
        {stale && " Update it every few days so the labels stay right."}
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-xs font-medium text-gray-500 dark:text-zinc-400">
          Comment karma
          <input inputMode="numeric" value={karma} onChange={(e) => setKarma(e.target.value.replace(/\D/g, ""))} className={`${input} mt-1 block w-32`} />
        </label>
        <label className="text-xs font-medium text-gray-500 dark:text-zinc-400">
          Account age in months
          <input inputMode="numeric" value={months} onChange={(e) => setMonths(e.target.value.replace(/\D/g, ""))} className={`${input} mt-1 block w-32`} />
        </label>
        <button type="button" disabled={busy || !karma || !months} onClick={save} className={`${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`}>
          Save
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  );
}

// What each subreddit is known to require, with a form to add one and Remove for saved ones.
function RequirementsCard({ data, onChange }: { data: Data; onChange: () => void }) {
  const [subreddit, setSubreddit] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isSaved = (name: string) => data.saved.some((r) => r.subreddit.toLowerCase() === name.toLowerCase());

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onChange();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function describe(r: SubRequirement) {
    const parts: string[] = [];
    if (r.minCommentKarma) parts.push(`${r.minCommentKarma} comment karma`);
    if (r.minAccountDays) parts.push(`account ${r.minAccountDays} days old`);
    if (r.askModsFirst) parts.push("ask the mods first");
    if (r.noPromotion) parts.push("no promotion allowed");
    if (r.postedOk && !parts.length) parts.push("you've posted here before");
    return parts.join(", ") || "no limits known";
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5">
      <h2 className="text-sm font-bold text-gray-900 dark:text-zinc-100">What each subreddit requires</h2>
      <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
        Most subreddits keep their limits secret. These come from bot messages you got, or from posting there. Anything not listed shows as Unknown.
      </p>
      <ul className="mt-3 divide-y divide-gray-100 dark:divide-zinc-800">
        {data.requirements.map((r) => {
          const status = eligibility(r.subreddit, data.account, data.requirements);
          return (
            <li key={r.subreddit} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
              <span className="font-semibold text-orange-600 dark:text-orange-400">r/{r.subreddit}</span>
              <span className="text-gray-700 dark:text-zinc-300">{describe(r)}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[status.state]}`}>{status.label}</span>
              {isSaved(r.subreddit) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => sendJSON(`/api/admin/reddit-account?subreddit=${encodeURIComponent(r.subreddit)}`, "DELETE"))}
                  className="ml-auto text-xs font-medium text-gray-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400 cursor-pointer"
                >
                  Remove
                </button>
              )}
              {r.note && <p className="w-full text-xs text-gray-500 dark:text-zinc-400">{r.note}</p>}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 dark:border-zinc-800">
        <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">Add one from a bot message</p>
        <input value={subreddit} onChange={(e) => setSubreddit(e.target.value)} placeholder="Subreddit, like developersIndia" className={`${input} w-full`} />
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Paste the message the bot showed you" className={`${input} w-full`} />
        <button
          type="button"
          disabled={busy || !subreddit.trim() || !message.trim()}
          onClick={async () => {
            if (await run(() => sendJSON("/api/admin/reddit-account", "POST", { subreddit, message }))) {
              setSubreddit("");
              setMessage("");
            }
          }}
          className={`${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`}
        >
          Save
        </button>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </section>
  );
}

// Reddit drafts waiting for review. A new one is written every hour while fewer than five are waiting; nothing
// is posted until the admin sends it from Reddit's own form.
export default function RedditDraftsPage() {
  const { data: session, status } = useSession();
  const [data, setData] = useState<Data | null>(null);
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
    setNote(d.error || (d.added ? "New draft added." : d.reason ? `No new draft, ${d.reason}.` : ""));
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
              <p className="text-xs text-gray-500 dark:text-zinc-400">A new draft every hour, only for subreddits you can post in. Tap Post on Reddit and send it there.</p>
            </div>
          </div>
          <button type="button" disabled={writing} onClick={writeNow} className={`${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`}>
            {writing ? "Writing, up to a minute…" : "Write one now"}
          </button>
        </header>

        <div className="space-y-4 px-4 py-5 sm:px-6">
          {note && <p className="text-sm text-gray-600 dark:text-zinc-300">{note}</p>}
          <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            Post one or two a day at most, in different subreddits, and check each subreddit&apos;s rules on self-promotion first. Many posts with the same link in a short time can get the account or reblet.com flagged as spam.
          </p>

          {!data ? (
            <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          ) : (
            <DraftLists data={data} onChange={load} />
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
