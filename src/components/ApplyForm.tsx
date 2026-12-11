"use client";

import { useSession, signIn } from "next-auth/react";
import { useState, useRef } from "react";
import Link from "next/link";

const FIELD =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-100 dark:border-white/15 dark:bg-[#0f1113] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/30 dark:focus:ring-white/10";
const LABEL = "text-sm font-medium text-gray-700 dark:text-zinc-300";

function BackLink({ id }: { id: string }) {
  return (
    <nav className="py-5">
      <Link
        href={`/jobs/${id}`}
        className="-my-2 inline-flex items-center gap-2 py-2 text-sm font-medium text-gray-500 transition-colors hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5" />
          <path d="M12 19l-7-7 7-7" />
        </svg>
        Back to job
      </Link>
    </nav>
  );
}

// Anyone can apply: signed-in people apply as themselves, guests add their name and email.
export default function ApplyForm({ id }: { id: string }) {
  const { data: session, status } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const honeypot = useRef<HTMLInputElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const form = new FormData();
      form.append("jobSlug", id);
      form.append("note", note);
      if (!session) {
        form.append("name", name);
        form.append("email", email);
        form.append("website", honeypot.current?.value ?? "");
      }
      if (resumeFile) form.append("resume", resumeFile);

      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (data.success) {
        setDone(true);
      } else {
        setError(data.error || "Something went wrong");
      }
    } catch {
      setError("Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <main className="min-h-screen bg-white dark:bg-[#0f1113]">
        <div className="mx-auto flex max-w-xl flex-col gap-4 px-6 pt-20" aria-hidden="true">
          <div className="h-7 w-56 animate-pulse rounded-full bg-gray-100 dark:bg-white/10" />
          <div className="h-12 animate-pulse rounded-xl bg-gray-100 dark:bg-white/10" />
          <div className="h-28 animate-pulse rounded-xl bg-gray-100 dark:bg-white/10" />
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="min-h-screen bg-white dark:bg-[#0f1113]">
        <div className="mx-auto flex min-h-screen max-w-xl flex-col px-6">
          <BackLink id={id} />
          <div className="flex flex-1 flex-col items-center justify-center gap-5 pb-20 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-500/15">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">Application submitted!</h1>
            <p className="text-sm text-gray-500 dark:text-zinc-400">The hiring team will review your application.</p>
            <Link
              href="/jobs"
              className="mt-4 rounded-full border border-gray-200 px-6 py-3 text-sm font-medium text-gray-600 transition-colors hover:border-gray-400 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white/30"
            >
              Browse more jobs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white dark:bg-[#0f1113]">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col px-6">
        <BackLink id={id} />

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100">Apply for this role</h1>
            {session ? (
              <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">
                Applying as <span className="font-medium text-gray-700 dark:text-zinc-200">{session.user?.name}</span> ({session.user?.email})
              </p>
            ) : (
              <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">No account needed. The hiring team will reply to the email you give here.</p>
            )}
          </div>

          {!session && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5">
                  <span className={LABEL}>Full name</span>
                  <input required maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={FIELD} />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className={LABEL}>Email</span>
                  <input required type="email" maxLength={254} autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={FIELD} />
                </label>
              </div>
              {/* Hidden from people; bots that fill every field give themselves away. */}
              <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
              <button
                type="button"
                onClick={() => signIn("google", { callbackUrl: window.location.href })}
                className="-mt-2 self-start text-sm font-medium text-gray-500 underline-offset-4 transition-colors hover:text-gray-800 hover:underline cursor-pointer dark:text-zinc-400 dark:hover:text-zinc-200"
              >
                Have an account? Fill this in with Google
              </button>
            </>
          )}

          <div className="flex flex-col gap-1.5">
            <span className={LABEL}>
              Resume <span className="font-normal text-gray-400 dark:text-zinc-500">(PDF or DOCX)</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="max-w-full truncate rounded-xl border border-dashed border-gray-300 px-4 py-3 text-sm font-medium text-gray-600 transition-colors hover:border-gray-400 cursor-pointer dark:border-white/20 dark:text-zinc-300 dark:hover:border-white/35"
              >
                {resumeFile ? resumeFile.name : "Choose file"}
              </button>
              {resumeFile && (
                <button
                  type="button"
                  onClick={() => {
                    setResumeFile(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="text-sm text-red-500 hover:text-red-600 cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResumeFile(e.target.files?.[0] || null)} className="hidden" />
          </div>

          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>
              Note to hiring team <span className="font-normal text-gray-400 dark:text-zinc-500">(optional)</span>
            </span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why are you interested in this role?" rows={4} maxLength={3000} className={`${FIELD} resize-none`} />
          </label>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="mt-4 w-full cursor-pointer rounded-full border-2 border-black bg-green-300 py-3.5 text-base font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none disabled:pointer-events-none disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Application"}
          </button>
        </form>
      </div>
    </main>
  );
}
