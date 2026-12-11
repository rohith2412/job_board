"use client";

import { useState } from "react";

export default function UnsubscribeEmailsForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("sending");
    try {
      const res = await fetch("/api/unsubscribe/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) return setStatus("done");
      const data = await res.json().catch(() => null);
      setError(data?.error || "Something went wrong. Try again.");
    } catch {
      setError("Something went wrong. Try again.");
    }
    setStatus("idle");
  }

  if (status === "done") {
    return (
      <>
        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-5 dark:bg-white/10">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-gray-900 mb-2 dark:text-zinc-100">You&apos;re unsubscribed</h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400">You won&apos;t get any more emails about new posts on Reblet.</p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-xl font-bold text-gray-900 mb-2 dark:text-zinc-100">Unsubscribe from Reblet emails</h1>
      <p className="text-sm text-gray-500 mb-6 dark:text-zinc-400">Enter your email and we&apos;ll stop sending you emails about new posts.</p>
      <form onSubmit={submit} className="w-full flex flex-col gap-3">
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError("");
          }}
          placeholder="you@example.com"
          className="w-full rounded-full border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none focus:border-gray-900 dark:border-white/10 dark:text-zinc-100 dark:focus:border-white/60"
        />
        {error && <p className="text-xs text-red-500 dark:text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-full bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer dark:bg-white dark:text-gray-900"
        >
          {status === "sending" ? "Unsubscribing…" : "Unsubscribe"}
        </button>
      </form>
    </>
  );
}
