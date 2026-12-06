"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import type { PublicPost } from "@/lib/social";
import type { PublicProfile } from "@/lib/profile";
import Avatar from "@/components/feed/Avatar";
import AuthorBadge from "@/components/feed/AuthorBadge";
import FeedHeader from "@/components/feed/FeedHeader";
import FeedList from "@/components/feed/FeedList";
import FollowList, { type FollowTab } from "@/components/feed/FollowList";
import EditProfileSheet from "@/components/feed/EditProfileSheet";
import { displayLink } from "@/lib/profile-link";
import { trackProfileView } from "@/components/feed/track";

type Profile = PublicProfile;

type Tab = "posts" | "photos";

const ICON = {
  pin: "M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0118 0zM12 13a3 3 0 100-6 3 3 0 000 6z",
  link: "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71",
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  share: "M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13",
  chart: "M3 3v18h18M7 15l4-4 3 3 6-6",
  check: "M20 6L9 17l-5-5",
  message: "M21 11.5a8.4 8.4 0 01-9 8.4 8.6 8.6 0 01-3.9-.9L3 21l1.9-5.1A8.4 8.4 0 1121 11.5z",
};

function Icon({ d, size = 16, className = "" }: { d: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d={d} />
    </svg>
  );
}

function Stat({ value, label, onClick }: { value: number; label: string; onClick?: () => void }) {
  const body = (
    <>
      <span className="block text-xl font-extrabold tabular-nums text-gray-900 dark:text-white">{value.toLocaleString("en-US")}</span>
      <span className="block text-xs font-medium text-gray-500 dark:text-zinc-400">{label}</span>
    </>
  );
  const cls = "rounded-2xl border border-gray-200 bg-white px-3 py-3 text-center dark:border-zinc-800 dark:bg-white/[0.03]";
  return onClick ? (
    <button onClick={onClick} className={`${cls} transition-all hover:border-gray-300 hover:shadow-sm cursor-pointer dark:hover:border-zinc-700 dark:hover:bg-white/[0.06]`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// `initial` and `initialPosts` arrive server-rendered, so the profile and its newest posts are in the page's HTML.
export default function ProfileView({ id, initial, initialPosts = [] }: { id: string; initial?: Profile; initialPosts?: PublicPost[] }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [profile, setProfile] = useState<Profile | null>(initial ?? null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [list, setList] = useState<FollowTab | null>(null);
  // /profile and "Edit profile" links land here with ?edit=1, which opens the editor on your own profile.
  const params = useSearchParams();
  const [editing, setEditing] = useState(params.get("edit") === "1");
  const [tab, setTab] = useState<Tab>("posts");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initial) {
      trackProfileView(id);
      return;
    }
    let cancelled = false;
    fetch(`/api/feed/users/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setProfile(d);
        trackProfileView(id);
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [id, initial]);

  const closeList = useCallback(() => setList(null), []);
  const closeEditor = useCallback(() => {
    setEditing(false);
    if (params.get("edit")) router.replace(`/feed/u/${id}`, { scroll: false });
  }, [params, router, id]);

  // Following someone from the list changes this profile's "following" count when it's your own profile.
  const refreshCounts = useCallback(() => {
    fetch(`/api/feed/users/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProfile((p) => (p ? { ...p, counts: d.counts } : p)))
      .catch(() => {});
  }, [id]);

  async function toggleFollow() {
    if (!profile) return;
    setBusy(true);
    const res = await fetch("/api/feed/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: id }),
    });
    if (res.status === 401) router.push(`/login?callbackUrl=/feed/u/${id}`);
    else if (res.ok) {
      const d = await res.json();
      setProfile({ ...profile, followedByMe: d.following, counts: { ...profile.counts, followers: d.followers } });
    }
    setBusy(false);
  }

  async function share() {
    const url = `${window.location.origin}/feed/u/${id}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ url, title: `${profile?.user.name ?? "Profile"} on Reblet` });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  const joined = profile ? new Date(profile.user.joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "";

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title={profile?.user.name ?? "Profile"} back />
      {missing && <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">This profile doesn&apos;t exist.</p>}
      {!profile && !missing && (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      )}
      {profile && (
        <>
          <section className="px-3 pt-3 sm:px-4 sm:pt-4">
            <div className="rounded-3xl border border-gray-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-full border border-gray-200 p-1 dark:border-zinc-800">
                  <Avatar name={profile.user.name} image={profile.user.image} official={profile.user.official} size={88} />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={share}
                    aria-label="Share profile"
                    title={copied ? "Link copied" : "Share profile"}
                    className="flex h-9 items-center gap-1.5 rounded-full border border-gray-300 px-3 text-sm font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:hover:bg-white/5"
                  >
                    <Icon d={copied ? ICON.check : ICON.share} />
                    <span className="hidden sm:inline">{copied ? "Copied" : "Share"}</span>
                  </button>
                  {profile.isMe ? (
                    <>
                      <Link
                        href="/feed/analytics"
                        aria-label="Analytics"
                        title="Analytics"
                        className="flex h-9 items-center gap-1.5 rounded-full border border-gray-300 px-3 text-sm font-semibold transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-white/5"
                      >
                        <Icon d={ICON.chart} />
                        <span className="hidden sm:inline">Analytics</span>
                      </Link>
                      <button
                        onClick={() => setEditing(true)}
                        className="h-9 rounded-full bg-gray-900 px-4 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                      >
                        Edit profile
                      </button>
                    </>
                  ) : (
                    <>
                      {/* Only people who follow each other can chat. */}
                      {profile.followedByMe && profile.followsMe && !profile.user.official && !profile.user.ai && (
                        <Link
                          href={`/feed/messages/${profile.user.id}`}
                          aria-label={`Message ${profile.user.name}`}
                          title="Message"
                          className="flex h-9 items-center gap-1.5 rounded-full border border-gray-300 px-3 text-sm font-semibold transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-white/5"
                        >
                          <Icon d={ICON.message} />
                          <span className="hidden sm:inline">Message</span>
                        </Link>
                      )}
                      <button
                        onClick={toggleFollow}
                        disabled={busy}
                        className={`h-9 rounded-full px-5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          profile.followedByMe
                            ? "border border-gray-300 hover:border-red-300 hover:text-red-600 dark:border-zinc-700 dark:hover:border-red-500/50 dark:hover:text-red-400"
                            : "bg-gray-900 text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                        }`}
                      >
                        {profile.followedByMe ? "Following" : profile.followsMe ? "Follow back" : "Follow"}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="relative mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-extrabold tracking-tight">{profile.user.name}</h2>
                  <AuthorBadge user={profile.user} />
                  {profile.followsMe && (
                    <span className="rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-600 dark:bg-white/10 dark:text-zinc-300">Follows you</span>
                  )}
                </div>
                {profile.user.bio ? (
                  <p className="mt-2 max-w-prose whitespace-pre-line text-[15px] leading-relaxed text-gray-800 dark:text-zinc-200">{profile.user.bio}</p>
                ) : (
                  profile.isMe && (
                    <button onClick={() => setEditing(true)} className="mt-2 text-[15px] text-gray-400 transition-colors hover:text-gray-700 cursor-pointer dark:text-zinc-500 dark:hover:text-zinc-300">
                      + Add a bio so people know who you are
                    </button>
                  )
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-gray-500 dark:text-zinc-400">
                  {profile.user.location && (
                    <span className="flex items-center gap-1.5">
                      <Icon d={ICON.pin} size={15} />
                      {profile.user.location}
                    </span>
                  )}
                  {profile.user.link && (
                    <a href={profile.user.link} target="_blank" rel="noopener noreferrer nofollow ugc" className="flex min-w-0 items-center gap-1.5 font-medium text-[#1d9bf0] hover:underline">
                      <Icon d={ICON.link} size={15} className="shrink-0" />
                      <span className="truncate">{displayLink(profile.user.link)}</span>
                    </a>
                  )}
                  <span className="flex items-center gap-1.5">
                    <Icon d={ICON.calendar} size={15} />
                    Joined {joined}
                  </span>
                </div>

                {profile.mutuals.count > 0 && (
                  <button onClick={() => setList("followers")} className="mt-3 flex items-center gap-2 text-left text-[13px] text-gray-500 hover:underline cursor-pointer dark:text-zinc-400">
                    <span className="flex -space-x-2">
                      {profile.mutuals.people.map((m) => (
                        <span key={m.id} className="rounded-full ring-2 ring-white dark:ring-zinc-900">
                          <Avatar name={m.name} image={m.image} official={m.official} size={22} />
                        </span>
                      ))}
                    </span>
                    <span>
                      Followed by {profile.mutuals.people.slice(0, 2).map((m) => m.name).join(", ")}
                      {profile.mutuals.count > 2 ? ` and ${profile.mutuals.count - 2} other${profile.mutuals.count - 2 === 1 ? "" : "s"} you follow` : ""}
                    </span>
                  </button>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <Stat value={profile.counts.posts} label={profile.counts.posts === 1 ? "Post" : "Posts"} />
                  <Stat value={profile.counts.followers} label={profile.counts.followers === 1 ? "Follower" : "Followers"} onClick={() => setList("followers")} />
                  <Stat value={profile.counts.following} label="Following" onClick={() => setList("following")} />
                </div>
              </div>
            </div>

            {profile.isMe && (() => {
              const steps = [
                { done: Boolean(profile.user.image), label: "Add a photo", action: () => setEditing(true) },
                { done: Boolean(profile.user.bio), label: "Write a bio", action: () => setEditing(true) },
                { done: Boolean(profile.user.location), label: "Add your location", action: () => setEditing(true) },
                { done: Boolean(profile.user.link), label: "Add a website", action: () => setEditing(true) },
                { done: profile.counts.posts > 0, label: "Share your first post", action: () => router.push("/feed") },
              ];
              const done = steps.filter((x) => x.done).length;
              if (done === steps.length) return null;
              return (
                <div className="mt-3 rounded-3xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-bold">Finish your profile</p>
                    <p className="text-xs font-semibold tabular-nums text-gray-500 dark:text-zinc-400">
                      {done}/{steps.length}
                    </p>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                    <div className="h-full rounded-full bg-[#1d9bf0] transition-all" style={{ width: `${(done / steps.length) * 100}%` }} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {steps.map((x) => (
                      <button
                        key={x.label}
                        onClick={x.action}
                        disabled={x.done}
                        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          x.done
                            ? "border-transparent bg-gray-100 text-gray-400 line-through dark:bg-white/5 dark:text-zinc-500"
                            : "border-gray-300 text-gray-700 hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/5"
                        }`}
                      >
                        {x.done && <Icon d={ICON.check} size={12} />}
                        {x.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
          </section>

          <div role="tablist" aria-label="Profile content" className="mt-3 grid grid-cols-2 border-b border-gray-100 dark:border-zinc-800">
            {(
              [
                ["posts", "Posts", profile.counts.posts],
                ["photos", "Photos", profile.counts.photos],
              ] as const
            ).map(([key, label, n]) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className="relative py-3 text-[15px] font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-white/5"
              >
                <span className={tab === key ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>
                  {label} <span className="font-normal tabular-nums opacity-60">{n}</span>
                </span>
                {tab === key && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white" />}
              </button>
            ))}
          </div>
          {editing && profile.isMe && (
            <EditProfileSheet
              initial={{ name: profile.user.name, image: profile.user.image, bio: profile.user.bio, location: profile.user.location, link: profile.user.link }}
              onClose={closeEditor}
              onSaved={(next) => {
                setProfile((p) => (p ? { ...p, user: { ...p.user, ...next } } : p));
                closeEditor();
              }}
            />
          )}
          {list && (
            <FollowList
              userId={id}
              name={profile.user.name}
              tab={list}
              counts={profile.counts}
              onTab={setList}
              onClose={closeList}
              onFollowChange={refreshCounts}
            />
          )}
          <FeedList
            key={tab}
            query={{ author: id, sort: "new", ...(tab === "photos" ? { media: "1" } : {}) }}
            signedIn={Boolean(session?.user)}
            fresh={tab === "posts" ? initialPosts : []}
            empty={
              <div>
                <p className="font-semibold">{tab === "photos" ? "No photos yet" : profile.isMe ? "You haven't posted yet" : "No posts yet"}</p>
                <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
                  {profile.isMe ? "Share an update, a win or a question and it'll show up here." : `When ${profile.user.name} posts, it'll show up here.`}
                </p>
                {profile.isMe && (
                  <Link href="/feed" className="mt-4 inline-block rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-zinc-200">
                    Write a post
                  </Link>
                )}
              </div>
            }
          />
        </>
      )}
    </main>
  );
}
