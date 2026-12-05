"use client";
/* eslint-disable @next/next/no-img-element -- company logos are stored on R2 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicUser } from "@/lib/social";
import Avatar from "./Avatar";
import AuthorBadge from "./AuthorBadge";

type Sidebar = {
  whoToFollow: PublicUser[];
  jobs: { slug: string; title: string; company: string; location: string; logo: string }[];
  topics: { label: string; href: string; posts: number }[];
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-100 dark:border-zinc-800">
      <h2 className="px-4 pb-1 pt-3 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

// Search, people to follow, new roles from the job board, and topics.
export default function RightRail() {
  const router = useRouter();
  const [data, setData] = useState<Sidebar | null>(null);
  const [q, setQ] = useState("");
  const [following, setFollowing] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    fetch("/api/feed/sidebar", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && d && setData(d))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function follow(id: string) {
    const res = await fetch("/api/feed/follow", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id }) });
    if (res.status === 401) return router.push("/login?callbackUrl=/feed");
    if (res.ok) {
      const d = await res.json();
      setFollowing((s) => {
        const next = new Set(s);
        if (d.following) next.add(id);
        else next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(q.trim() ? `/feed?q=${encodeURIComponent(q.trim())}` : "/feed");
        }}
      >
        <label className="flex items-center gap-3 rounded-full bg-gray-100 px-4 py-2.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-gray-300 dark:focus-within:ring-white/25 dark:bg-white/10 dark:focus-within:bg-[#0f1113]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-gray-500 dark:text-zinc-400" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts" aria-label="Search posts" className="w-full bg-transparent text-[15px] focus:outline-none" />
        </label>
      </form>

      {data && data.whoToFollow.length > 0 && (
        <Card title="Who to follow">
          <ul>
            {data.whoToFollow.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                <Link href={`/feed/u/${u.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={u.name} image={u.image} official={u.official} size={40} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1">
                      <span className="truncate font-semibold hover:underline">{u.name}</span>
                      <AuthorBadge user={u} />
                    </span>
                    {u.bio && <span className="block truncate text-sm text-gray-500 dark:text-zinc-400">{u.bio}</span>}
                  </span>
                </Link>
                <button
                  onClick={() => follow(u.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-bold cursor-pointer ${
                    following.has(u.id) ? "border border-gray-300 dark:border-zinc-700" : "bg-gray-900 text-white dark:bg-white dark:text-black"
                  }`}
                >
                  {following.has(u.id) ? "Following" : "Follow"}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {data && data.jobs.length > 0 && (
        <Card title="New roles">
          <ul>
            {data.jobs.map((j) => (
              <li key={j.slug}>
                <Link href={`/jobs/${j.slug}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                  {j.logo ? (
                    <img src={j.logo} alt="" className="h-9 w-9 shrink-0 rounded-lg border border-gray-200 bg-white object-contain p-0.5 dark:border-zinc-700" />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-200 text-sm font-bold text-gray-700 dark:bg-zinc-800 dark:text-zinc-200">{j.company[0]}</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{j.title}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-zinc-400">
                      {j.company} · {j.location}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/jobs" className="block px-4 py-3 text-sm font-medium text-[#1d9bf0] hover:bg-gray-50 dark:hover:bg-white/5">
            Show all jobs
          </Link>
        </Card>
      )}

      {data && data.topics.length > 0 && (
        <Card title="Topics">
          <ul className="pb-2">
            {data.topics.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="flex items-baseline justify-between gap-3 px-4 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                  <span className="truncate font-semibold">{t.label}</span>
                  <span className="shrink-0 text-xs text-gray-500 dark:text-zinc-400">
                    {t.posts} {t.posts === 1 ? "post" : "posts"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <p className="px-2 text-xs text-gray-400 dark:text-zinc-500">
        <Link href="/about" className="hover:underline">About</Link> · <Link href="/privacy" className="hover:underline">Privacy</Link> ·{" "}
        <Link href="/terms" className="hover:underline">Terms</Link> · © 2026 Reblet
      </p>
    </div>
  );
}
