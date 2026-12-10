"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/feed/Avatar";
import { TOPICS } from "@/lib/topics";

const ADMIN_EMAIL = "rohithra75@gmail.com";
const TEXT_MAX = 2000;
const PHOTOS_MAX = 4;

type Account = { id: string; number: number; name: string; image: string; bio: string; location: string; link: string; posts: number; lastPostAt: string | null };

const button =
  "inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default disabled:opacity-50";
const dark = `${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`;
const outline = `${button} border border-gray-200 text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/5`;
const input =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";
const card = "rounded-2xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-5";

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Couldn't save");
  return data as { accounts: Account[] };
}

// Post to the feed as one of the Team accounts, with an optional topic and photos.
function Composer({ accounts, selected, onSelect }: { accounts: Account[]; selected: string; onSelect: (id: string) => void }) {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [posted, setPosted] = useState<{ id: string; name: string } | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const account = accounts.find((a) => a.id === selected);

  async function post() {
    if (!account) return;
    setBusy(true);
    setError("");
    setPosted(null);
    const form = new FormData();
    form.append("accountId", account.id);
    form.append("text", text);
    if (topic) form.append("topic", topic);
    photos.forEach((p) => form.append("photos", p));
    const res = await fetch("/api/admin/team/post", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Couldn't post");
    setPosted({ id: data.id, name: account.name });
    setText("");
    setTopic("");
    setPhotos([]);
  }

  return (
    <section id="composer" className={card}>
      <h2 className="text-sm font-bold text-gray-900 dark:text-zinc-100">Post as a Team account</h2>
      <div className="mt-3 flex items-center gap-3">
        {account && <Avatar name={account.name} image={account.image} size={40} />}
        <select value={selected} onChange={(e) => onSelect(e.target.value)} className={`${input} w-auto min-w-0 flex-1`} aria-label="Account to post as">
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
        rows={5}
        placeholder="What should this account post?"
        className={`${input} mt-3`}
        aria-label="Post text"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className={`${input} w-auto`} aria-label="Topic">
          <option value="">Topic: pick automatically</option>
          {TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <input
          ref={files}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
          multiple
          hidden
          onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, PHOTOS_MAX))}
        />
        <button type="button" onClick={() => files.current?.click()} className={outline}>
          {photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""}` : "Add photos"}
        </button>
        {photos.length > 0 && (
          <button type="button" onClick={() => setPhotos([])} className="text-xs text-gray-500 hover:text-red-600 dark:text-zinc-400 cursor-pointer">
            Remove photos
          </button>
        )}
        <span className="ml-auto text-xs text-gray-400 dark:text-zinc-500">
          {text.length}/{TEXT_MAX}
        </span>
        <button type="button" disabled={busy || !account || (!text.trim() && !photos.length)} onClick={post} className={dark}>
          {busy ? "Posting…" : "Post"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {posted && (
        <p className="mt-2 text-sm text-green-700 dark:text-green-400">
          Posted as {posted.name}.{" "}
          <Link href={`/feed/post/${posted.id}`} target="_blank" className="font-semibold underline">
            View it
          </Link>
        </p>
      )}
    </section>
  );
}

// One Team account's profile: photo, name, bio, location and link.
function AccountCard({ account, onSaved, onPostAs }: { account: Account; onSaved: (accounts: Account[]) => void; onPostAs: () => void }) {
  const [form, setForm] = useState({ name: account.name, image: account.image, bio: account.bio, location: account.location, link: account.link });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const changed = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== account[k]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("file", picked);
    body.append("folder", "avatars");
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Upload failed");
    setForm((f) => ({ ...f, image: data.url }));
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      onSaved((await send("/api/admin/team", "PATCH", { id: account.id, ...form })).accounts);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    }
    setBusy(false);
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <article className={card}>
      <div className="flex items-start gap-4">
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <Avatar name={form.name} image={form.image} size={56} />
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={upload} />
          <button type="button" disabled={busy} onClick={() => file.current?.click()} className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 cursor-pointer">
            {form.image ? "Change" : "Add photo"}
          </button>
          {form.image && (
            <button type="button" onClick={() => setForm((f) => ({ ...f, image: "" }))} className="text-xs text-gray-500 hover:text-red-600 dark:text-zinc-400 cursor-pointer">
              Remove
            </button>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <input value={form.name} onChange={set("name")} maxLength={100} className={`${input} font-semibold`} aria-label="Name" />
            <span className="shrink-0 rounded-full bg-gray-100 px-1.5 py-px text-[10px] font-semibold text-gray-600 dark:bg-white/10 dark:text-zinc-300">Team</span>
          </div>
          <input value={form.bio} onChange={set("bio")} maxLength={160} placeholder="Bio" className={input} aria-label="Bio" />
          <div className="flex gap-2">
            <input value={form.location} onChange={set("location")} maxLength={60} placeholder="Location" className={input} aria-label="Location" />
            <input value={form.link} onChange={set("link")} maxLength={200} placeholder="Link" className={input} aria-label="Link" />
          </div>
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button type="button" disabled={busy || !changed} onClick={save} className={dark}>
              {saved ? "Saved" : "Save"}
            </button>
            <button type="button" onClick={onPostAs} className={outline}>
              Post as
            </button>
            <Link href={`/feed/u/${account.id}`} target="_blank" className="text-sm text-gray-500 hover:underline dark:text-zinc-400">
              Profile
            </Link>
            <span className="ml-auto text-xs text-gray-400 dark:text-zinc-500">
              {account.posts} post{account.posts === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

// Accounts the admin runs: edit their profiles and post to the feed as them. Their posts show a small "Team" label.
export default function TeamPage() {
  const { data: session, status } = useSession();
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = session?.user?.email === ADMIN_EMAIL;

  const load = useCallback(() => {
    fetch("/api/admin/team", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setAccounts(d.accounts))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  const current = accounts?.some((a) => a.id === selected) ? selected : (accounts?.[0]?.id ?? "");

  async function create(count: number) {
    setBusy(true);
    setError("");
    try {
      setAccounts((await send("/api/admin/team", "POST", { count })).accounts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create accounts");
    }
    setBusy(false);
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
              <h1 className="text-lg font-bold leading-tight text-gray-900 dark:text-zinc-100">Team accounts</h1>
              <p className="text-xs text-gray-500 dark:text-zinc-400">Edit their profiles and post as them. Their posts show a small Team label.</p>
            </div>
          </div>
          {accounts && accounts.length > 0 && (
            <button type="button" disabled={busy} onClick={() => create(1)} className={outline}>
              Add an account
            </button>
          )}
        </header>

        <div className="space-y-4 px-4 py-5 sm:px-6">
          {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          {!accounts ? (
            <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
          ) : accounts.length === 0 ? (
            <div className={`${card} text-center`}>
              <p className="text-sm text-gray-600 dark:text-zinc-300">No Team accounts yet. They start as &quot;Team member 1&quot; and so on, with no photo, for you to fill in.</p>
              <button type="button" disabled={busy} onClick={() => create(20)} className={`${dark} mt-4`}>
                {busy ? "Creating…" : "Create 20 Team accounts"}
              </button>
            </div>
          ) : (
            <>
              <Composer accounts={accounts} selected={current} onSelect={setSelected} />
              {accounts.map((a) => (
                <AccountCard
                  key={`${a.id}-${a.name}-${a.image}`}
                  account={a}
                  onSaved={setAccounts}
                  onPostAs={() => {
                    setSelected(a.id);
                    document.getElementById("composer")?.scrollIntoView({ behavior: "smooth" });
                  }}
                />
              ))}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
