"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { RAW_KEYS, storage } from "@/lib/storage";

interface Rating {
  score: number;
  grade: string;
  summary: string;
  strengths: string[];
  improvements: string[];
  tip: string;
}

function ScoreRing({ score, grade }: { score: number; grade: string }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 80
      ? "#22c55e"
      : score >= 60
      ? "#eab308"
      : score >= 40
      ? "#f97316"
      : "#ef4444";
  const bgColor =
    score >= 80
      ? "#f0fdf4"
      : score >= 60
      ? "#fefce8"
      : score >= 40
      ? "#fff7ed"
      : "#fef2f2";
  const label =
    score >= 80
      ? "Great"
      : score >= 60
      ? "Good"
      : score >= 40
      ? "Fair"
      : "Needs work";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-40 h-40 rounded-full" style={{ background: bgColor }}>
        <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="7" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-extrabold text-gray-900 tracking-tight dark:text-zinc-100">{score}</span>
          <span className="text-xs font-bold tracking-wider uppercase mt-0.5" style={{ color }}>
            {grade}
          </span>
        </div>
      </div>
      <span
        className="text-xs font-semibold px-3 py-1 rounded-full"
        style={{ color, background: bgColor }}
      >
        {label}
      </span>
    </div>
  );
}

function daysUntil(dateStr: string) {
  const ms = new Date(dateStr).getTime() - Date.now();
  return Math.max(1, Math.ceil(ms / 86400000));
}

export default function RankPage() {
  const { data: session, status } = useSession();
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [otherLinks, setOtherLinks] = useState<string[]>([""]);
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [error, setError] = useState("");
  const [rating, setRating] = useState<Rating | null>(null);
  const [canRate, setCanRate] = useState(true);
  const [nextRateDate, setNextRateDate] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") {
      setLoadingSaved(false);
      return;
    }
    fetch("/api/rate-profile")
      .then((r) => r.json())
      .then((data) => {
        if (data.rating) {
          setRating(data.rating);
          setCanRate(data.canRateAgain);
          setNextRateDate(data.nextRateDate);
          storage.setRaw(RAW_KEYS.ratePromoRated, "1");
          if (data.links) {
            setGithub(data.links.github);
            setLinkedin(data.links.linkedin);
            if (data.links.otherLinks?.length) {
              setOtherLinks(data.links.otherLinks);
            }
            setBio(data.links.bio);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSaved(false));
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setRating(null);
    setLoading(true);

    try {
      const res = await fetch("/api/rate-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          github,
          linkedin,
          otherLinks: otherLinks.filter((l) => l.trim()),
          bio,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
      } else {
        setRating(data.rating);
        setCanRate(false);
        const next = new Date(
          Date.now() + 7 * 86400000
        ).toISOString();
        setNextRateDate(next);
        storage.setRaw(RAW_KEYS.ratePromoRated, "1");
      }
    } catch {
      setError("Failed to get rating");
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading" || loadingSaved) {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center dark:bg-[#0f1113]">
        <div className="w-8 h-8 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin dark:border-white/10" />
      </main>
    );
  }

  if (status !== "authenticated") {
    return (
      <main className="min-h-screen bg-white flex items-center justify-center px-6 dark:bg-[#0f1113]">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-3 dark:text-zinc-100">
            Rate your profile
          </h1>
          <p className="text-gray-500 mb-6 dark:text-zinc-400">
            Sign in to get your AI-powered profile rating.
          </p>
          <Link
            href="/login?callbackUrl=/rank"
            className="inline-flex px-6 py-3 rounded-full text-sm font-semibold border-2 border-black bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] transition-all"
          >
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white dark:bg-[#0f1113]">
      <div className="mx-auto max-w-2xl px-6 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-gray-600 transition-colors mb-8 dark:text-zinc-500 dark:hover:text-zinc-300"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5" />
            <path d="M12 19l-7-7 7-7" />
          </svg>
          Back to jobs
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 tracking-tight mb-2 dark:text-zinc-100">
          Rate your profile
        </h1>
        <p className="text-gray-500 mb-10 dark:text-zinc-400">
          Drop your links below and our AI will rate your online presence as a
          software engineer.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 dark:text-zinc-300">
              GitHub
            </label>
            <input
              type="url"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="https://github.com/username"
              disabled={!canRate}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all disabled:bg-gray-50 disabled:text-gray-500 dark:border-white/10 dark:text-zinc-200 dark:focus:border-white/40"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 dark:text-zinc-300">
              LinkedIn
            </label>
            <input
              type="url"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              placeholder="https://linkedin.com/in/username"
              disabled={!canRate}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all disabled:bg-gray-50 disabled:text-gray-500 dark:border-white/10 dark:text-zinc-200 dark:focus:border-white/40"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 dark:text-zinc-300">
              Other links
              <span className="text-gray-400 font-normal dark:text-zinc-500"> - portfolio, resume, Devpost, Behance, blog, etc.</span>
            </label>
            <div className="flex flex-col gap-2">
              {otherLinks.map((link, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="url"
                    value={link}
                    onChange={(e) => {
                      const updated = [...otherLinks];
                      updated[i] = e.target.value;
                      setOtherLinks(updated);
                    }}
                    placeholder="https://..."
                    disabled={!canRate}
                    className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all disabled:bg-gray-50 disabled:text-gray-500 dark:border-white/10 dark:text-zinc-200 dark:focus:border-white/40"
                  />
                  {otherLinks.length > 1 && canRate && (
                    <button
                      type="button"
                      onClick={() =>
                        setOtherLinks(otherLinks.filter((_, j) => j !== i))
                      }
                      className="px-3 text-gray-400 hover:text-red-500 transition-colors cursor-pointer dark:text-zinc-500"
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
              {canRate && otherLinks.length < 5 && (
                <button
                  type="button"
                  onClick={() => setOtherLinks([...otherLinks, ""])}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors cursor-pointer self-start mt-1 dark:text-zinc-500 dark:hover:text-zinc-300"
                >
                  + Add another link
                </button>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5 dark:text-zinc-300">
              About you{" "}
              <span className="text-gray-400 font-normal dark:text-zinc-500">(optional)</span>
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief intro - what you're working on, what roles you're targeting..."
              rows={3}
              disabled={!canRate}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-gray-400 focus:ring-2 focus:ring-gray-100 transition-all resize-none disabled:bg-gray-50 disabled:text-gray-500 dark:border-white/10 dark:text-zinc-200 dark:focus:border-white/40"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-4 py-2.5 rounded-xl dark:text-red-400 dark:bg-red-500/10">
              {error}
            </p>
          )}

          {canRate ? (
            <button
              type="submit"
              disabled={loading || (!github && !linkedin && !otherLinks.some((l) => l.trim()))}
              className="w-full py-3.5 rounded-full text-sm font-semibold transition-all cursor-pointer border-2 border-black bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "AI is rating your profile..." : "Rate my profile"}
            </button>
          ) : (
            <div className="w-full py-3.5 rounded-full text-sm font-semibold text-center border-2 border-gray-200 bg-gray-50 text-gray-400 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-500">
              Next rating available in {nextRateDate ? daysUntil(nextRateDate) : 7} days
            </div>
          )}
        </form>

        {rating && (
          <div className="mt-12 flex flex-col items-center gap-6">
            <div className="w-full h-px bg-gray-100 dark:bg-white/10" />

            <ScoreRing score={rating.score} grade={rating.grade} />

            <div className="w-full rounded-2xl border border-gray-100 bg-gray-50/50 p-5 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-center text-gray-600 text-sm leading-relaxed dark:text-zinc-400">
                {rating.summary}
              </p>
            </div>

            <div className="w-full flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider dark:text-zinc-500">
                Strengths
              </h3>
              <div className="flex flex-col gap-2">
                {rating.strengths.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 bg-green-50 border border-green-100 rounded-xl px-4 py-3 dark:bg-green-500/10"
                  >
                    <div className="w-5 h-5 rounded-full bg-green-200 flex items-center justify-center shrink-0 mt-0.5">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    <span className="text-sm text-green-800 dark:text-green-300">{s}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider dark:text-zinc-500">
                Improvements
              </h3>
              <div className="flex flex-col gap-2">
                {rating.improvements.map((s, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 dark:bg-amber-500/10"
                  >
                    <div className="w-5 h-5 rounded-full bg-amber-200 flex items-center justify-center shrink-0 mt-0.5">
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </div>
                    <span className="text-sm text-amber-800">{s}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full flex flex-col gap-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider dark:text-zinc-500">
                Pro tip
              </h3>
              <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 dark:bg-blue-500/10">
                <div className="w-5 h-5 rounded-full bg-blue-200 flex items-center justify-center shrink-0 mt-0.5">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 16v-4M12 8h.01" />
                  </svg>
                </div>
                <span className="text-sm text-blue-800">{rating.tip}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
