"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import type { PublicPost } from "@/lib/social";
import Composer from "@/components/feed/Composer";
import FeedHeader from "@/components/feed/FeedHeader";
import FeedList from "@/components/feed/FeedList";

type Tab = "for-you" | "following";

export default function FeedPage() {
  const { data: session, status } = useSession();
  const [tab, setTab] = useState<Tab>("for-you");
  const [fresh, setFresh] = useState<PublicPost[]>([]);
  const signedIn = Boolean(session?.user);

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl border-x border-gray-100 dark:border-zinc-800">
      <FeedHeader title="Feed">
        <div role="tablist" aria-label="Feed" className="grid grid-cols-2">
          {([
            ["for-you", "For you"],
            ["following", "Following"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className="relative py-3 text-sm font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-[#0f1113]"
            >
              <span className={tab === key ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>{label}</span>
              {tab === key && <span className="absolute inset-x-1/3 bottom-0 h-1 rounded-full bg-green-500" />}
            </button>
          ))}
        </div>
      </FeedHeader>

      {status === "loading" ? null : signedIn ? (
        <Composer name={session!.user!.name ?? "You"} image={session!.user!.image ?? ""} onPosted={(post) => setFresh((f) => [post, ...f])} />
      ) : (
        <div className="flex flex-col items-start gap-3 border-b border-gray-100 px-4 py-5 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Join the conversation</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400">Share wins, ask questions and follow other students on the same hunt.</p>
          </div>
          <Link
            href="/login?callbackUrl=/feed"
            className="shrink-0 rounded-full border-2 border-black bg-green-300 px-5 py-2 text-sm font-semibold text-black shadow-[0_3px_0_0_#000]"
          >
            Sign in
          </Link>
        </div>
      )}

      <FeedList
        key={tab}
        tab={tab}
        signedIn={signedIn}
        fresh={tab === "for-you" ? fresh : []}
        empty={
          tab === "following" ? (
            <div className="flex flex-col items-center gap-2">
              <p className="font-semibold">{signedIn ? "Nothing here yet" : "Sign in to see who you follow"}</p>
              <p className="max-w-xs text-sm text-gray-500 dark:text-zinc-400">
                Follow people from their profile to see their posts here.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <p className="font-semibold">Be the first to post</p>
              <p className="max-w-xs text-sm text-gray-500 dark:text-zinc-400">Share an offer, an interview story or a question.</p>
            </div>
          )
        }
      />
    </main>
  );
}
