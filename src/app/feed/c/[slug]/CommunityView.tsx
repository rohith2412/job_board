"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import type { PublicPost } from "@/lib/social";
import type { PublicCommunity } from "@/lib/communities";
import { COMMUNITY_ABOUT_MAX, COMMUNITY_RULES_MAX } from "@/lib/community-limits";
import FeedHeader from "@/components/feed/FeedHeader";
import Composer from "@/components/feed/Composer";
import FeedList from "@/components/feed/FeedList";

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
        <div className="rounded-3xl border border-gray-200 p-5 dark:border-zinc-800">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gray-900 text-2xl font-bold text-white dark:bg-white dark:text-black">
                {community.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-extrabold">{community.name}</h1>
                <p className="text-sm text-gray-500 dark:text-zinc-400">
                  {plural(community.memberCount, "member")} · {plural(community.postCount, "post")} · Public
                </p>
              </div>
            </div>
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
