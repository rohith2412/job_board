"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useState } from "react";
import type { PublicPost } from "@/lib/social";
import { TOPICS, topicOf } from "@/lib/topics";
import Composer from "@/components/feed/Composer";
import FeedList from "@/components/feed/FeedList";

const TABS = [
  { key: "hot", label: "For you" },
  { key: "new", label: "Latest" },
  { key: "top", label: "Top" },
  { key: "following", label: "Following" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function FeedPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<TabKey>("hot");
  const [fresh, setFresh] = useState<PublicPost[]>([]);
  const signedIn = Boolean(session?.user);

  const saved = params.get("tab") === "saved";
  const q = params.get("q") ?? "";
  const topic = topicOf(params.get("topic"));
  const setTopic = (value: string | null) => router.push(value ? `/feed?topic=${value}` : "/feed");

  const query = saved
    ? { tab: "saved", sort: "new" }
    : { sort: tab === "following" ? "new" : tab, ...(tab === "following" ? { tab: "following" } : {}), ...(topic ? { topic: topic.value } : {}), ...(q ? { q } : {}) };
  const title = saved ? "Saved" : q ? `Results for “${q}”` : topic ? topic.label : "Home";

  return (
    <main className="min-h-screen w-full">
      <div className="sticky top-[57px] z-30 border-b border-gray-100 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0f1113]/85">
        <div className="flex items-center gap-3 px-4 pt-3">
          {(saved || q || topic) && (
            <Link href="/feed" aria-label="Back to home" className="-ml-2 rounded-full p-1.5 hover:bg-gray-100 dark:hover:bg-white/10">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
            </Link>
          )}
          <h1 className="truncate text-xl font-extrabold">{title}</h1>
        </div>
        {!saved && (
          <>
            <div role="tablist" aria-label="Sort" className="mt-1 grid grid-cols-4">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className="relative py-3 text-[15px] font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-white/5"
                >
                  <span className={tab === t.key ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>{t.label}</span>
                  {tab === t.key && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-green-500" />}
                </button>
              ))}
            </div>
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-gray-100 px-4 py-2.5 dark:border-zinc-800">
              <button
                onClick={() => setTopic(null)}
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium cursor-pointer ${!topic ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "border border-gray-200 text-gray-600 dark:border-zinc-700 dark:text-zinc-300"}`}
              >
                All
              </button>
              {TOPICS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTopic(t.value)}
                  className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium cursor-pointer ${topic?.value === t.value ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "border border-gray-200 text-gray-600 dark:border-zinc-700 dark:text-zinc-300"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {!saved && !q && (status === "loading" ? null : signedIn ? (
        <Composer
          name={session!.user!.name ?? "You"}
          image={session!.user!.image ?? ""}
          defaultTopic={topic?.value}
          onPosted={(post) => setFresh((f) => [post, ...f])}
        />
      ) : (
        <div className="flex flex-col items-start gap-3 border-b border-gray-100 px-4 py-5 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Join the conversation</p>
            <p className="text-sm text-gray-500 dark:text-zinc-400">Share wins, ask questions and follow other students on the same hunt.</p>
          </div>
          <Link href="/login?callbackUrl=/feed" className="shrink-0 rounded-full border-2 border-black bg-green-300 px-5 py-2 text-sm font-semibold text-black shadow-[0_3px_0_0_#000]">
            Sign in
          </Link>
        </div>
      ))}

      <FeedList
        key={JSON.stringify(query)}
        query={query}
        signedIn={signedIn}
        fresh={!saved && !q && tab !== "top" && (!topic || fresh.some((p) => p.topic === topic.value)) ? fresh : []}
        empty={
          <div className="flex flex-col items-center gap-2">
            <p className="font-semibold">{saved ? "No saved posts yet" : q ? "No posts match your search" : tab === "following" ? "Nothing here yet" : "Be the first to post"}</p>
            <p className="max-w-xs text-sm text-gray-500 dark:text-zinc-400">
              {saved
                ? "Tap the bookmark on any post to save it for later."
                : tab === "following"
                  ? "Follow people from their profile or from Who to follow to see their posts here."
                  : "Share an offer, an interview story or a question."}
            </p>
          </div>
        }
      />
    </main>
  );
}
