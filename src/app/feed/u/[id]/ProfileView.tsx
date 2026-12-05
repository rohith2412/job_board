"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
/* eslint-disable @next/next/no-img-element -- avatar choices are small local SVGs */
import Avatar from "@/components/feed/Avatar";
import { AVATARS } from "@/lib/avatars";
import FeedHeader from "@/components/feed/FeedHeader";
import FeedList from "@/components/feed/FeedList";

type Profile = {
  user: PublicUser & { joinedAt: string };
  counts: { posts: number; followers: number; following: number };
  followedByMe: boolean;
  isMe: boolean;
};

export default function ProfileView({ id }: { id: string }) {
  const router = useRouter();
  const { data: session, update: refreshSession } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/users/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        if (cancelled) return;
        setProfile(d);
        setBio(d.user.bio);
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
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

  async function saveProfile() {
    if (!profile) return;
    setBusy(true);
    setSaveError("");
    const res = await fetch("/api/feed/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bio, ...(pick ? { image: pick } : {}) }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      setProfile({ ...profile, user: { ...profile.user, bio: d.bio ?? profile.user.bio, image: d.image ?? profile.user.image } });
      setEditing(false);
      setPick(null);
      // Refreshes the photo in the navbar and composer.
      if (d.image) await refreshSession();
    } else setSaveError(d.error || "Couldn't save");
    setBusy(false);
  }

  const joined = profile ? new Date(profile.user.joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "";

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl border-x border-gray-100 dark:border-zinc-800">
      <FeedHeader title={profile?.user.name ?? "Profile"} back />
      {missing && <p className="px-6 py-16 text-center text-sm text-gray-500 dark:text-zinc-400">This profile doesn&apos;t exist.</p>}
      {!profile && !missing && (
        <div className="flex justify-center py-16">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-gray-800 dark:border-zinc-700 dark:border-t-zinc-200" />
        </div>
      )}
      {profile && (
        <>
          <section className="border-b border-gray-100 px-4 pb-4 dark:border-zinc-800">
            <div className="-mx-4 h-24 bg-gradient-to-r from-green-200 via-green-300 to-emerald-200 dark:from-green-950 dark:via-green-900 dark:to-emerald-950" />
            <div className="-mt-10 flex items-end justify-between gap-3">
              <div className="rounded-full border-4 border-white dark:border-zinc-950">
                <Avatar name={profile.user.name} image={pick ?? profile.user.image} official={profile.user.official} size={80} />
              </div>
              {profile.isMe ? (
                <button
                  onClick={() => setEditing((e) => !e)}
                  className="rounded-full border border-gray-300 px-4 py-1.5 text-sm font-semibold hover:bg-gray-50 cursor-pointer dark:border-zinc-700 dark:hover:bg-zinc-900"
                >
                  {editing ? "Cancel" : "Edit profile"}
                </button>
              ) : (
                <button
                    onClick={toggleFollow}
                    disabled={busy}
                    className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                      profile.followedByMe
                        ? "border border-gray-300 hover:border-red-300 hover:text-red-600 dark:border-zinc-700"
                        : "bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                    }`}
                  >
                    {profile.followedByMe ? "Following" : "Follow"}
                </button>
              )}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <h2 className="text-xl font-bold">{profile.user.name}</h2>
              {profile.user.official && <span className="rounded-full bg-green-300 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-black">Official</span>}
            </div>
            {editing ? (
              <div className="mt-3 flex flex-col gap-3">
                <div>
                  <p className="mb-2 text-sm font-semibold">Profile picture</p>
                  <div role="radiogroup" aria-label="Choose an avatar" className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                    {AVATARS.map((a) => {
                      const selected = (pick ?? profile.user.image) === a.src;
                      return (
                        <button
                          key={a.src}
                          role="radio"
                          aria-checked={selected}
                          aria-label={a.label}
                          title={a.label}
                          onClick={() => setPick(a.src)}
                          className={`aspect-square rounded-full p-0.5 transition-all cursor-pointer ${
                            selected ? "ring-[3px] ring-green-500" : "ring-1 ring-gray-200 hover:ring-gray-400 dark:ring-zinc-700 dark:hover:ring-zinc-500"
                          }`}
                        >
                          <img src={a.src} alt="" className="h-full w-full rounded-full bg-gray-50 dark:bg-zinc-900" />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-sm font-semibold">Bio</p>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                  rows={2}
                  placeholder="e.g. CS @ UofT '27 · looking for Summer 2027 SWE internships"
                  className="w-full resize-none rounded-xl border border-gray-200 bg-transparent px-3 py-2 text-[15px] focus:border-gray-400 focus:outline-none dark:border-zinc-700"
                />
                {saveError && <p className="text-sm text-red-600">{saveError}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">{160 - bio.length}</span>
                  <button onClick={saveProfile} disabled={busy} className="rounded-full bg-gray-900 px-4 py-1.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50 dark:bg-white dark:text-black">
                    Save
                  </button>
                </div>
              </div>
            ) : (
              profile.user.bio && <p className="mt-1 text-[15px] text-gray-700 dark:text-zinc-300">{profile.user.bio}</p>
            )}
            <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">Joined {joined}</p>
            <div className="mt-2 flex gap-4 text-sm">
              <span><strong className="text-gray-900 dark:text-white">{profile.counts.posts}</strong> <span className="text-gray-500 dark:text-zinc-400">posts</span></span>
              <span><strong className="text-gray-900 dark:text-white">{profile.counts.followers}</strong> <span className="text-gray-500 dark:text-zinc-400">followers</span></span>
              <span><strong className="text-gray-900 dark:text-white">{profile.counts.following}</strong> <span className="text-gray-500 dark:text-zinc-400">following</span></span>
            </div>
          </section>
          <FeedList
            author={id}
            signedIn={Boolean(session?.user)}
            empty={<p className="text-sm text-gray-500 dark:text-zinc-400">{profile.isMe ? "You haven't posted yet." : "No posts yet."}</p>}
          />
        </>
      )}
    </main>
  );
}
