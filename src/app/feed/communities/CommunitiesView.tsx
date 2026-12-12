"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import FeedHeader from "@/components/feed/FeedHeader";
import type { PublicCommunity } from "@/lib/communities";
import { COMMUNITY_ABOUT_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULES_MAX } from "@/lib/community-limits";

const plural = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;
const field =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-[15px] outline-none transition-colors focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-500";

// Every community, biggest first, and a form to start one.
export default function CommunitiesView() {
  const router = useRouter();
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [list, setList] = useState<PublicCommunity[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [about, setAbout] = useState("");
  const [rules, setRules] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/communities", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setList(d.communities))
      .catch(() => !cancelled && setList([]));
    return () => {
      cancelled = true;
    };
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await fetch("/api/communities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, about, rules }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Couldn't create the community. Try again.");
    // Done: close the form and list the new community at the top, then open it.
    setCreating(false);
    setName("");
    setAbout("");
    setRules("");
    setList((l) => [d.community, ...(l ?? []).filter((c) => c.id !== d.community.id)]);
    router.push(`/feed/c/${d.community.slug}`);
  }

  async function join(c: PublicCommunity) {
    if (!signedIn) return router.push(`/login?callbackUrl=${encodeURIComponent("/feed/communities")}`);
    const res = await fetch(`/api/communities/${c.slug}/members`, { method: "POST" });
    if (!res.ok) return;
    const d = await res.json();
    setList((l) => l?.map((x) => (x.id === c.id ? { ...x, joined: true, memberCount: d.memberCount } : x)) ?? null);
  }

  return (
    <main className="min-h-screen w-full">
      <FeedHeader title="Communities" />

      <section className="px-3 pt-3 sm:px-4 sm:pt-4">
        {!creating && list?.length ? (
          // Once there are communities, starting one is a small bar so the list comes first.
          <button
            onClick={() => (signedIn ? setCreating(true) : router.push(`/login?callbackUrl=${encodeURIComponent("/feed/communities")}`))}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-gray-300 px-4 py-2.5 text-left text-sm font-semibold text-gray-600 transition-colors hover:border-gray-400 hover:bg-gray-50 hover:text-gray-900 cursor-pointer dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-white/5 dark:hover:text-white"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-white dark:bg-white dark:text-black">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </span>
            Create a community
          </button>
        ) : !creating ? (
          <div className="flex flex-col items-start gap-3 rounded-2xl border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
            <div>
              <p className="font-semibold">Start your own community</p>
              <p className="text-sm text-gray-500 dark:text-zinc-400">Name it, write its rules, and decide what stays up. Anyone can join.</p>
            </div>
            <button
              onClick={() => (signedIn ? setCreating(true) : router.push(`/login?callbackUrl=${encodeURIComponent("/feed/communities")}`))}
              className="shrink-0 rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Create community
            </button>
          </div>
        ) : (
          <form onSubmit={create} className="space-y-3 rounded-2xl border border-gray-200 p-4 dark:border-zinc-800">
            <p className="font-semibold">New community</p>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={COMMUNITY_NAME_MAX} required placeholder="e.g. Summer 2027 Interns" className={field} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">What it&apos;s about <span className="font-normal text-gray-400">(optional)</span></span>
              <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={COMMUNITY_ABOUT_MAX} placeholder="One line people see before they join" className={field} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Rules for posting <span className="font-normal text-gray-400">(optional, you can change them later)</span></span>
              <textarea
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                maxLength={COMMUNITY_RULES_MAX}
                rows={4}
                placeholder={"1. Be kind\n2. Stay on topic\n3. No spam or self-promotion"}
                className={`${field} resize-y`}
              />
            </label>
            <p className="text-xs text-gray-500 dark:text-zinc-400">Communities are public and have no member limit. Posts can have text and photos, no videos. As the creator you can remove any post or comment.</p>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreating(false)} className="rounded-full px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer dark:text-zinc-300 dark:hover:bg-white/10">
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || name.trim().length < 3}
                className="rounded-full bg-gray-900 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
              >
                {busy ? "Creating…" : "Create"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="px-3 py-3 sm:px-4">
        {list === null ? (
          <ul aria-hidden="true" className="animate-pulse space-y-2">
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="h-20 rounded-2xl bg-gray-100 dark:bg-zinc-800/60" />
            ))}
          </ul>
        ) : list.length === 0 ? (
          <p className="px-4 py-14 text-center text-sm text-gray-500 dark:text-zinc-400">No communities yet. Start the first one.</p>
        ) : (
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-zinc-800 dark:border-zinc-800">
            {list.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-lg font-bold text-white dark:bg-white dark:text-black">
                  {c.name.slice(0, 1).toUpperCase()}
                </span>
                <Link href={`/feed/c/${c.slug}`} className="min-w-0 flex-1">
                  <span className="block truncate font-semibold hover:underline">{c.name}</span>
                  <span className="block truncate text-sm text-gray-500 dark:text-zinc-400">
                    {plural(c.memberCount, "member")} · {plural(c.postCount, "post")}
                    {c.about ? ` · ${c.about}` : ""}
                  </span>
                </Link>
                {c.joined ? (
                  <span className="shrink-0 text-sm font-medium text-gray-500 dark:text-zinc-400">{c.isOwner ? "Yours" : "Joined"}</span>
                ) : (
                  <button
                    onClick={() => join(c)}
                    className="shrink-0 rounded-full bg-gray-900 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-black cursor-pointer dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                  >
                    Join
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
