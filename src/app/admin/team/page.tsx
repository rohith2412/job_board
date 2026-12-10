"use client";

import { useSession } from "next-auth/react";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/feed/Avatar";

const ADMIN_EMAIL = "rohithra75@gmail.com";
const TEXT_MAX = 2000;
const PHOTOS_MAX = 4;

type Account = { id: string; number: number; name: string; image: string; bio: string; location: string; link: string; posts: number; lastPostAt: string | null };

const button =
  "inline-flex h-10 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-default disabled:opacity-40";
const dark = `${button} bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200`;
const field =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500";

async function patchAccount(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/team", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Couldn't save");
  return data.accounts as Account[];
}

// Uploads a picked photo and makes it the account's profile picture.
async function uploadPhoto(id: string, file: File) {
  const body = new FormData();
  body.append("file", file);
  body.append("folder", "avatars");
  const res = await fetch("/api/upload", { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return patchAccount({ id, image: data.url });
}

const CameraIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

// A profile photo that opens the file picker when tapped and saves the new photo right away.
function PhotoPicker({ account, size, onSaved, onError }: { account: Account; size: number; onSaved: (a: Account[]) => void; onError: (m: string) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          file.current?.click();
        }}
        aria-label={`Change ${account.name}'s photo`}
        className="group relative shrink-0 rounded-full cursor-pointer"
      >
        <Avatar name={account.name} image={account.image} size={size} />
        <span
          className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity ${
            busy ? "opacity-100" : account.image ? "opacity-0 group-hover:opacity-100" : "opacity-100 bg-black/30"
          }`}
        >
          {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <CameraIcon />}
        </span>
      </button>
      <input
        ref={file}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onClick={(e) => e.stopPropagation()}
        onChange={async (e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          if (!picked) return;
          setBusy(true);
          try {
            onSaved(await uploadPhoto(account.id, picked));
          } catch (err) {
            onError(err instanceof Error ? err.message : "Upload failed");
          }
          setBusy(false);
        }}
      />
    </>
  );
}

// The window for one account: its profile at the top, then a box to post as it.
function AccountSheet({ account, onClose, onSaved }: { account: Account; onClose: () => void; onSaved: (a: Account[]) => void }) {
  const [name, setName] = useState(account.name);
  const [bio, setBio] = useState(account.bio);
  const [location, setLocation] = useState(account.location);
  const [link, setLink] = useState(account.link);
  const [savingProfile, setSavingProfile] = useState(false);
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [posting, setPosting] = useState(false);
  const [posted, setPosted] = useState<string | null>(null);
  const [error, setError] = useState("");
  const files = useRef<HTMLInputElement>(null);
  const profileChanged =
    name.trim() !== account.name || bio.trim() !== account.bio || location.trim() !== account.location || link.trim() !== account.link;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function saveProfile() {
    setSavingProfile(true);
    setError("");
    try {
      const list = await patchAccount({ id: account.id, name, bio, location, link });
      // Show what was saved: the server trims text and tidies the link.
      const now = list.find((a) => a.id === account.id);
      if (now) {
        setName(now.name);
        setBio(now.bio);
        setLocation(now.location);
        setLink(now.link);
      }
      onSaved(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save");
    }
    setSavingProfile(false);
  }

  async function post() {
    setPosting(true);
    setError("");
    setPosted(null);
    const form = new FormData();
    form.append("accountId", account.id);
    form.append("text", text);
    photos.forEach((p) => form.append("photos", p));
    const res = await fetch("/api/admin/team/post", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    setPosting(false);
    if (!res.ok) return setError(data.error || "Couldn't post");
    setPosted(data.id);
    setText("");
    setPhotos([]);
    // Reload the list so the post count goes up.
    onSaved([]);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={account.name}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-zinc-900 sm:max-w-lg sm:rounded-3xl"
      >
        <div className="flex items-center gap-4">
          <PhotoPicker account={account} size={72} onSaved={onSaved} onError={setError} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold text-gray-900 dark:text-zinc-100">{account.name}</p>
            <Link href={`/feed/u/${account.id}`} target="_blank" className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">
              View profile
            </Link>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 self-start rounded-full p-2 text-gray-500 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10 cursor-pointer">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* The profile, as shown on the account's profile page. */}
        <div className="mt-5 space-y-3">
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={`${field} mt-1 font-semibold`} />
          </label>
          <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400">
            Bio
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={2} placeholder="A line about this person" className={`${field} mt-1 resize-none`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400">
              Location
              <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={60} placeholder="Bangalore, India" className={`${field} mt-1`} />
            </label>
            <label className="block text-xs font-medium text-gray-500 dark:text-zinc-400">
              Link
              <input value={link} onChange={(e) => setLink(e.target.value)} maxLength={200} placeholder="github.com/name" className={`${field} mt-1`} />
            </label>
          </div>
          {profileChanged && (
            <button type="button" disabled={savingProfile || !name.trim()} onClick={saveProfile} className={dark}>
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
          )}
        </div>

        <div className="mt-5 border-t border-gray-100 pt-5 dark:border-zinc-800">
          <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Post as {account.name}</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
            rows={5}
            placeholder="Write a post…"
            aria-label="Post text"
            className={`${field} mt-2 resize-none`}
          />
          <input
            ref={files}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/heic"
            multiple
            hidden
            onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, PHOTOS_MAX))}
          />
          <div className="mt-3 flex items-center gap-3">
            <button type="button" onClick={() => (photos.length ? setPhotos([]) : files.current?.click())} className="text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer">
              {photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""} · remove` : "+ Photos"}
            </button>
            <span className="ml-auto text-xs text-gray-400 dark:text-zinc-500">{text.length ? `${text.length}/${TEXT_MAX}` : ""}</span>
            <button type="button" disabled={posting || (!text.trim() && !photos.length)} onClick={post} className={dark}>
              {posting ? "Posting…" : "Post"}
            </button>
          </div>
          {posted && (
            <p className="mt-3 text-sm text-green-700 dark:text-green-400">
              Posted.{" "}
              <Link href={`/feed/post/${posted}`} target="_blank" className="font-semibold underline">
                View it
              </Link>
            </p>
          )}
          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </div>
      </div>
    </div>
  );
}

// The admin's Team accounts as a grid of profiles. Tap a photo to change it, tap a profile to edit it and post as it.
export default function TeamPage() {
  const { data: session, status } = useSession();
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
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

  // A save returns the whole updated list; an empty one (after posting) means "reload the counts".
  const saved = useCallback((list: Account[]) => (list.length ? setAccounts(list) : load()), [load]);

  async function create(count: number) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/team", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ count }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Couldn't create accounts");
    setAccounts(data.accounts);
  }

  if (status === "loading") return <main className="min-h-screen bg-gray-50 dark:bg-[#0f1113]" />;
  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 text-center dark:bg-[#0f1113]">
        <p className="text-sm text-gray-500 dark:text-zinc-400">This page is for the Reblet admin.</p>
      </main>
    );
  }

  const current = accounts?.find((a) => a.id === open);

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-[#0f1113]">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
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
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-gray-900 dark:text-zinc-100">Team accounts</h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400">Tap a photo to change it. Tap a profile to edit it or post as it.</p>
          </div>
          {accounts && accounts.length > 0 && accounts.length < 50 && (
            <button type="button" disabled={busy} onClick={() => create(1)} className="text-sm font-semibold text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100 cursor-pointer">
              + Add
            </button>
          )}
        </div>

        {error && <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}

        {!accounts ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <div className="mt-10 text-center">
            <p className="text-sm text-gray-600 dark:text-zinc-300">No Team accounts yet.</p>
            <button type="button" disabled={busy} onClick={() => create(20)} className={`${dark} mt-4`}>
              {busy ? "Creating…" : "Create 20 accounts"}
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {accounts.map((a) => (
              <div
                key={a.id}
                role="button"
                tabIndex={0}
                onClick={() => setOpen(a.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen(a.id)}
                className="flex cursor-pointer flex-col items-center rounded-2xl border border-gray-200 bg-white px-3 pt-5 pb-4 text-center transition-all hover:border-gray-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
              >
                <PhotoPicker account={a} size={72} onSaved={saved} onError={setError} />
                <p className="mt-3 w-full truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">{a.name}</p>
                <p className="mt-0.5 text-xs text-gray-400 dark:text-zinc-500">
                  {a.posts} post{a.posts === 1 ? "" : "s"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {current && <AccountSheet key={current.id} account={current} onClose={() => setOpen(null)} onSaved={saved} />}
    </main>
  );
}
