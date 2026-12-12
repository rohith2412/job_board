"use client";
/* eslint-disable @next/next/no-img-element -- community banners and pictures are pre-sized WebP files on R2 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useRef, useState } from "react";
import type { PublicPost } from "@/lib/social";
import type { PublicCommunity } from "@/lib/communities";
import { COMMUNITY_ABOUT_MAX, COMMUNITY_RULES_MAX } from "@/lib/community-limits";
import FeedHeader from "@/components/feed/FeedHeader";
import Composer from "@/components/feed/Composer";
import FeedList from "@/components/feed/FeedList";
import { communityInitial, communityTone } from "@/lib/community-style";

const plural = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;
const field =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[15px] outline-none transition-colors focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-500";

// One community: what it's about, its rules, Join/Leave, the post box for members, and its posts, newest first.
// The creator can edit the description and rules here, and remove any post or comment from its menu.
export default function CommunityView({ initial }: { initial: PublicCommunity }) {
  const router = useRouter();
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [community, setCommunity] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [about, setAbout] = useState(initial.about);
  const [rules, setRules] = useState(initial.rules);
  const [error, setError] = useState("");
  const [fresh, setFresh] = useState<PublicPost[]>([]);
  const tone = communityTone(community.name);
  const [uploading, setUploading] = useState<"banner" | "image" | null>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  // The admin changes the banner or picture: upload, then show it.
  async function upload(kind: "banner" | "image", e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(kind);
    setError("");
    const body = new FormData();
    body.set("kind", kind);
    body.set("file", file);
    const res = await fetch(`/api/communities/${community.slug}/media`, { method: "POST", body });
    const d = await res.json().catch(() => ({}));
    if (res.ok) setCommunity((c) => ({ ...c, [kind]: d[kind] }));
    else setError(d.error || "Upload failed. Try again.");
    setUploading(null);
  }

  async function removeMedia(kind: "banner" | "image") {
    setUploading(kind);
    const res = await fetch(`/api/communities/${community.slug}/media?kind=${kind}`, { method: "DELETE" });
    if (res.ok) setCommunity((c) => ({ ...c, [kind]: "" }));
    setUploading(null);
  }

  async function toggleJoin() {
    if (!signedIn) return router.push(`/login?callbackUrl=${encodeURIComponent(`/feed/c/${community.slug}`)}`);
    setBusy(true);
    setError("");
    const res = await fetch(`/api/communities/${community.slug}/members`, { method: community.joined ? "DELETE" : "POST" });
    const d = await res.json().catch(() => ({}));
    if (res.ok) setCommunity((c) => ({ ...c, joined: d.joined, memberCount: d.memberCount }));
    else setError(d.error || "Something went wrong. Try again.");
    setBusy(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch(`/api/communities/${community.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ about, rules }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setCommunity((c) => ({ ...c, about: d.community.about, rules: d.community.rules }));
      setEditing(false);
    } else setError(d.error || "Couldn't save. Try again.");
    setBusy(false);
  }

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title={community.name} back backHref="/feed/communities" />

      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="overflow-hidden rounded-3xl border border-gray-200 dark:border-zinc-800">
          <div className={`relative aspect-[3/1] max-h-44 w-full ${community.banner ? "bg-gray-100 dark:bg-zinc-800" : tone.cover}`}>
            {community.banner && <img src={community.banner} alt="" className="h-full w-full object-cover" />}
            {community.isOwner && (
              <>
                <input ref={bannerInput} type="file" accept="image/jpeg,image/png,image/webp,image/heic" hidden onChange={(e) => upload("banner", e)} />
                <button
                  onClick={() => bannerInput.current?.click()}
                  disabled={uploading !== null}
                  className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition-colors hover:bg-black/70 cursor-pointer disabled:opacity-60"
                >
                  <CameraIcon />
                  {uploading === "banner" ? "Uploading…" : community.banner ? "Change banner" : "Add banner"}
                </button>
              </>
            )}
          </div>
          <div className="px-5 pb-5">
          <div className="-mt-8 flex items-start justify-between gap-3">
            <span className="relative shrink-0">
              {community.image ? (
                <img src={community.image} alt="" className="h-16 w-16 rounded-2xl object-cover ring-4 ring-white dark:ring-[#0f1113]" />
              ) : (
                <span aria-hidden="true" className={`flex h-16 w-16 items-center justify-center rounded-2xl text-3xl font-extrabold ring-4 ring-white dark:ring-[#0f1113] ${tone.tile}`}>
                  {communityInitial(community.name)}
                </span>
              )}
              {community.isOwner && (
                <>
                  <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp,image/heic" hidden onChange={(e) => upload("image", e)} />
                  <button
                    onClick={() => imageInput.current?.click()}
                    disabled={uploading !== null}
                    aria-label={community.image ? "Change picture" : "Add picture"}
                    title={community.image ? "Change picture" : "Add picture"}
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-gray-900 text-white ring-2 ring-white transition-colors hover:bg-black cursor-pointer disabled:opacity-60 dark:bg-white dark:text-black dark:ring-[#0f1113]"
                  >
                    {uploading === "image" ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <CameraIcon />}
                  </button>
                </>
              )}
            </span>
            <div className="mt-11 shrink-0">
            {community.isOwner ? (
              <button
                onClick={() => setEditing((v) => !v)}
                className="h-9 shrink-0 rounded-full border border-gray-300 px-4 text-sm font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:hover:bg-white/5"
              >
                {editing ? "Close" : "Edit"}
              </button>
            ) : (
              <button
                onClick={toggleJoin}
                disabled={busy}
                className={`h-9 shrink-0 rounded-full px-5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  community.joined
                    ? "border border-gray-300 hover:border-red-300 hover:text-red-600 dark:border-zinc-700 dark:hover:border-red-500/50 dark:hover:text-red-400"
                    : "bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                }`}
              >
                {community.joined ? "Leave" : "Join"}
              </button>
            )}
            </div>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight">{community.name}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
            <Link href={`/feed/c/${community.slug}/members`} className="hover:underline">
              <span className="font-semibold text-gray-900 dark:text-white">{community.memberCount.toLocaleString("en-US")}</span> {community.memberCount === 1 ? "member" : "members"}
            </Link>
            <span className="mx-1.5" aria-hidden="true">·</span>
            {plural(community.postCount, "post")}
            <span className="mx-1.5" aria-hidden="true">·</span>
            Public
          </p>

          {editing ? (
            <form onSubmit={save} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-sm font-medium">What it&apos;s about</span>
                <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={COMMUNITY_ABOUT_MAX} className={field} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium">Rules for posting</span>
                <textarea value={rules} onChange={(e) => setRules(e.target.value)} maxLength={COMMUNITY_RULES_MAX} rows={6} className={`${field} resize-y`} />
              </label>
              {(community.banner || community.image) && (
                <div className="flex flex-wrap gap-2 text-sm">
                  {community.banner && (
                    <button type="button" onClick={() => removeMedia("banner")} disabled={uploading !== null} className="rounded-full border border-gray-300 px-3 py-1 font-medium hover:border-red-300 hover:text-red-600 cursor-pointer disabled:opacity-50 dark:border-zinc-700 dark:hover:text-red-400">
                      Remove banner
                    </button>
                  )}
                  {community.image && (
                    <button type="button" onClick={() => removeMedia("image")} disabled={uploading !== null} className="rounded-full border border-gray-300 px-3 py-1 font-medium hover:border-red-300 hover:text-red-600 cursor-pointer disabled:opacity-50 dark:border-zinc-700 dark:hover:text-red-400">
                      Remove picture
                    </button>
                  )}
                </div>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  {busy ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {community.about && <p className="mt-4 text-[15px] leading-relaxed">{community.about}</p>}
              {community.rules && (
                <div className="mt-4 rounded-2xl bg-gray-50 p-4 dark:bg-white/[0.04]">
                  <p className="text-sm font-semibold">Rules</p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-gray-700 dark:text-zinc-300">{community.rules}</p>
                </div>
              )}
              {community.isOwner && (
                <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">You created this community. You can remove any post or comment from its ··· menu.</p>
              )}
            </>
          )}
          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
          </div>
        </div>
      </section>

      {community.joined && signedIn ? (
        <Composer
          name={session!.user!.name ?? "You"}
          image={session!.user!.image ?? ""}
          communityId={community.id}
          onPosted={(post) => {
            setFresh((f) => [post, ...f]);
            setCommunity((c) => ({ ...c, postCount: c.postCount + 1 }));
          }}
        />
      ) : (
        <div className="mx-3 mt-3 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-gray-300 px-4 py-3 sm:mx-4 dark:border-zinc-700">
          <p className="text-sm text-gray-600 dark:text-zinc-300">Join {community.name} to post here.</p>
          <button onClick={toggleJoin} disabled={busy} className="shrink-0 text-sm font-bold hover:underline cursor-pointer disabled:opacity-50">
            {signedIn ? "Join" : "Sign in to join"}
          </button>
        </div>
      )}

      <div className="mt-3">
        <FeedList
          query={{ community: community.id, sort: "new" }}
          signedIn={signedIn}
          fresh={fresh}
          empty={
            <div>
              <p className="font-semibold">No posts yet</p>
              <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
                {community.joined ? "Be the first to post in this community." : <>Join to start the conversation. <Link href="/feed/communities" className="underline">See other communities</Link></>}
              </p>
            </div>
          }
        />
      </div>
    </main>
  );
}

function CameraIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}
