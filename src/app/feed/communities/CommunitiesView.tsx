"use client";
/* eslint-disable @next/next/no-img-element -- community banners and pictures are pre-sized WebP files on R2 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import FeedHeader from "@/components/feed/FeedHeader";
import type { PublicCommunity } from "@/lib/communities";
import { COMMUNITY_ABOUT_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULES_MAX } from "@/lib/community-limits";
import { communityInitial, communityTone } from "@/lib/community-style";

type Tab = "discover" | "joined";

const IDEAS = ["Summer 2027 Interns", "LeetCode Daily", "Data Science", "New Grads 2026", "Resume Reviews", "Startups & Founders"];

const count = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;
const field =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[15px] outline-none transition-colors placeholder:text-gray-400 focus:border-gray-900 dark:border-zinc-700 dark:bg-zinc-900 dark:placeholder:text-zinc-500 dark:focus:border-zinc-300";

// Discover every community (biggest first) or the ones you're in, and start your own.
export default function CommunitiesView() {
  const router = useRouter();
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);
  const [tab, setTab] = useState<Tab>("discover");
  const [list, setList] = useState<PublicCommunity[] | null>(null);
  const [draftName, setDraftName] = useState<string | null>(null);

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

  const toLogin = () => router.push(`/login?callbackUrl=${encodeURIComponent("/feed/communities")}`);
  const startNew = (name = "") => (signedIn ? setDraftName(name) : toLogin());

  async function join(c: PublicCommunity) {
    if (!signedIn) return toLogin();
    setList((l) => l?.map((x) => (x.id === c.id ? { ...x, joined: true, memberCount: x.memberCount + 1 } : x)) ?? null);
    const res = await fetch(`/api/communities/${c.slug}/members`, { method: "POST" });
    const d = await res.json().catch(() => null);
    setList((l) => l?.map((x) => (x.id === c.id ? (res.ok && d ? { ...x, joined: true, memberCount: d.memberCount } : c) : x)) ?? null);
  }

  const shown = list?.filter((c) => tab === "discover" || c.joined) ?? null;
  const taken = new Set(list?.map((c) => c.name.toLowerCase()));
  const ideas = IDEAS.filter((i) => !taken.has(i.toLowerCase()));

  return (
    <main className="min-h-screen w-full">
      <FeedHeader
        title="Communities"
        action={
          <button
            onClick={() => startNew()}
            className="flex h-9 items-center gap-1.5 rounded-full bg-gray-900 pl-3 pr-4 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            New
          </button>
        }
      >
        <div role="tablist" className="grid grid-cols-2">
          {(["discover", "joined"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => (t === "joined" && !signedIn ? toLogin() : setTab(t))}
              className="relative py-3 text-[15px] font-semibold transition-colors hover:bg-gray-50 cursor-pointer dark:hover:bg-white/5"
            >
              <span className={tab === t ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-zinc-500"}>{t === "discover" ? "Discover" : "Joined"}</span>
              {tab === t && <span className="absolute bottom-0 left-1/2 h-1 w-14 -translate-x-1/2 rounded-full bg-gray-900 dark:bg-white" />}
            </button>
          ))}
        </div>
      </FeedHeader>

      <div className="px-3 py-4 sm:px-4">
        {shown === null ? (
          <div aria-hidden="true" className="grid animate-pulse gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-44 rounded-2xl bg-gray-100 dark:bg-zinc-800/60" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold">{tab === "joined" ? "You haven't joined a community yet" : "No communities yet"}</p>
            <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
              {tab === "joined" ? "Find one on Discover, or start your own." : "Be the first to start one."}
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((c) => {
              const tone = communityTone(c.name);
              return (
                <li key={c.id} className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:shadow-none dark:hover:border-zinc-700">
                  <div className={`h-14 ${c.banner ? "bg-gray-100 dark:bg-zinc-800" : tone.cover}`}>
                    {c.banner && <img src={c.banner} alt="" loading="lazy" className="h-full w-full object-cover" />}
                  </div>
                  <div className="px-4 pb-4">
                    <div className="-mt-6 flex items-start justify-between gap-3">
                      {c.image ? (
                        <img src={c.image} alt="" loading="lazy" className="h-12 w-12 rounded-xl object-cover ring-4 ring-white dark:ring-zinc-900" />
                      ) : (
                        <span className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold ring-4 ring-white dark:ring-zinc-900 ${tone.tile}`}>
                          {communityInitial(c.name)}
                        </span>
                      )}
                      <div className="mt-9 shrink-0">
                      {c.joined ? (
                        <span className="relative z-10 rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-600 dark:border-zinc-700 dark:text-zinc-300">
                          {c.isOwner ? "Yours" : "Joined"}
                        </span>
                      ) : (
                        <button
                          onClick={() => join(c)}
                          className="relative z-10 rounded-full bg-gray-900 px-4 py-1.5 text-sm font-bold text-white transition-colors hover:bg-black cursor-pointer dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                        >
                          Join
                        </button>
                      )}
                      </div>
                    </div>
                    <Link href={`/feed/c/${c.slug}`} className="mt-2.5 block font-bold leading-snug after:absolute after:inset-0 group-hover:underline">
                      {c.name}
                    </Link>
                    <p className={`mt-1 line-clamp-2 min-h-[2.5rem] text-sm ${c.about ? "text-gray-600 dark:text-zinc-300" : "text-gray-400 dark:text-zinc-500"}`}>
                      {c.about || "No description yet."}
                    </p>
                    <p className="mt-3 text-[13px] text-gray-500 dark:text-zinc-400">
                      <span className="font-semibold text-gray-900 dark:text-white">{c.memberCount.toLocaleString("en-US")}</span> {c.memberCount === 1 ? "member" : "members"}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {count(c.postCount, "post")}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {tab === "discover" && list !== null && list.length < 6 && ideas.length > 0 && (
          <section className="mt-8">
            <h2 className="font-bold">Start one</h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-zinc-400">A few ideas. You name it, set the rules, and decide what stays up.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ideas.map((idea) => (
                <button
                  key={idea}
                  onClick={() => startNew(idea)}
                  className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3.5 py-1.5 text-sm font-medium transition-colors hover:border-gray-900 cursor-pointer dark:border-zinc-700 dark:hover:border-zinc-300"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" aria-hidden="true" className="text-gray-400"><path d="M12 5v14M5 12h14" /></svg>
                  {idea}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {draftName !== null && (
        <CreateSheet
          initialName={draftName}
          onClose={() => setDraftName(null)}
          onCreated={(c) => {
            setDraftName(null);
            setList((l) => [c, ...(l ?? [])]);
            router.push(`/feed/c/${c.slug}`);
          }}
        />
      )}
    </main>
  );
}

// The "new community" form, over the page.
function CreateSheet({ initialName, onClose, onCreated }: { initialName: string; onClose: () => void; onCreated: (c: PublicCommunity) => void }) {
  const [name, setName] = useState(initialName);
  const [about, setAbout] = useState("");
  const [rules, setRules] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  async function submit(e: React.FormEvent) {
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
    if (res.ok) onCreated(d.community);
    else setError(d.error || "Couldn't create the community. Try again.");
  }

  const tone = communityTone(name || "community");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="New community"
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl dark:bg-zinc-900"
      >
        <div className={`h-16 ${tone.cover} transition-colors`} />
        <div className="px-5 pb-5">
          <div className="-mt-7 flex items-end justify-between">
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-extrabold ring-4 ring-white transition-colors dark:ring-zinc-900 ${tone.tile}`}>
              {communityInitial(name || "?")}
            </span>
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-500 hover:bg-gray-100 cursor-pointer dark:text-zinc-400 dark:hover:bg-white/10">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
            </button>
          </div>
          <h2 className="mt-3 text-lg font-extrabold">New community</h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400">Public, no member limit. Text and photos only.</p>

          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1.5 flex justify-between text-sm font-semibold">
                Name <span className="font-normal tabular-nums text-gray-400">{name.length}/{COMMUNITY_NAME_MAX}</span>
              </span>
              <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={COMMUNITY_NAME_MAX} required placeholder="e.g. Summer 2027 Interns" className={field} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                About <span className="font-normal text-gray-400">· optional</span>
              </span>
              <input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={COMMUNITY_ABOUT_MAX} placeholder="One line people see before they join" className={field} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">
                Rules <span className="font-normal text-gray-400">· optional, editable later</span>
              </span>
              <textarea
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                maxLength={COMMUNITY_RULES_MAX}
                rows={4}
                placeholder={"1. Be kind\n2. Stay on topic\n3. No spam or self-promotion"}
                className={`${field} resize-y`}
              />
            </label>
          </div>

          <p className="mt-4 rounded-xl bg-gray-50 px-3 py-2.5 text-[13px] text-gray-600 dark:bg-white/[0.04] dark:text-zinc-300">
            As the creator, you can remove any post or comment in your community.
          </p>
          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={busy || name.trim().length < 3}
            className="mt-4 w-full rounded-full bg-gray-900 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-black cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            {busy ? "Creating…" : "Create community"}
          </button>
        </div>
      </form>
    </div>
  );
}
