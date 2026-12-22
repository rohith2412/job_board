"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CELL, FRAME, HEADLINE } from "@/lib/landing-style";

// Only same-site paths, so the login page can't be used as an open redirect.
function callbackUrlOr(fallback: string) {
  const raw = new URLSearchParams(window.location.search).get("callbackUrl");
  return raw && /^\/(?![/\\])/.test(raw) ? raw : fallback;
}

const INPUT =
  "w-full bg-transparent text-lg leading-tight text-gray-900 outline-none placeholder:text-gray-400 autofill:shadow-[inset_0_0_0_99px_#ffffff] dark:text-white dark:placeholder:text-zinc-500 dark:autofill:shadow-[inset_0_0_0_99px_#000000]";
const ROW = "min-h-[72px] md:min-h-[80px]";
const FOCUS = "outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current";

function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className={`flex cursor-text flex-col justify-center gap-0.5 px-4 focus-within:shadow-[inset_0_0_0_2px_currentColor] md:px-5 text-gray-900 dark:text-white ${ROW} ${CELL}`}>
      <span className="text-[14px] leading-tight opacity-70">{label}</span>
      <input required className={INPUT} {...input} />
    </label>
  );
}

// Signing in and signing up, as one box of cells.
export default function LoginForm() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isSignUp) {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, from: callbackUrlOr("") }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
    }

    const dest = callbackUrlOr(isSignUp ? "/welcome" : "/jobs");
    router.prefetch(dest);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError(isSignUp ? "Account created but login failed. Try signing in." : "Invalid email or password");
      setLoading(false);
      return;
    }

    router.push(dest);
  }

  return (
    <div className="min-w-0">
      <div className="flex flex-col justify-between gap-y-7 xl:min-h-[400px] xl:gap-y-0">
        <div>
          <h1 className={`${HEADLINE} animate-rise`}>{isSignUp ? "Create account" : "Sign in"}</h1>
          <p className="animate-rise mt-2 text-[16px] leading-6 text-gray-600 md:mt-4 md:text-lg md:leading-relaxed dark:text-zinc-300" style={{ animationDelay: "80ms" }}>
            {isSignUp ? "Sign up and we'll email you when new jobs match your profile." : "We'll email you when new jobs match your profile."}
          </p>
        </div>

        <div className={`animate-rise ${FRAME}`} style={{ animationDelay: "160ms" }}>
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: callbackUrlOr("/welcome") })}
            className={`flex w-full cursor-pointer items-center justify-center gap-3 text-lg font-semibold text-gray-900 transition-colors hover:bg-gray-100 dark:text-white dark:hover:bg-zinc-900 ${ROW} ${FOCUS} ${CELL}`}
          >
          <svg width="22" height="22" aria-hidden="true" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
            Continue with Google
          </button>

          <form onSubmit={handleSubmit}>
            <div className={`grid lg:grid-cols-2 ${isSignUp ? "xl:grid-cols-3" : ""}`}>
              {isSignUp && (
                <div className="lg:max-xl:col-span-2">
                  <Field label="Full name" type="text" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="John Doe" />
                </div>
              )}
              <Field label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              <Field
                label="Password"
                type="password"
                name="password"
                autoComplete={isSignUp ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignUp ? "At least 6 characters" : "Your password"}
                minLength={6}
              />
            </div>

            {error && (
              <p role="alert" className={`px-4 py-3 text-base font-medium text-red-700 md:px-5 dark:text-red-400 ${CELL}`}>
                {error}
              </p>
            )}

            <div className="grid grid-cols-2">
              <button
                type="submit"
                disabled={loading}
                className={`cursor-pointer bg-gray-900 px-3 text-lg font-semibold text-white transition-colors hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-black dark:hover:bg-zinc-300 ${ROW} ${FOCUS}`}
              >
                {loading ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setError("");
                }}
                className={`flex cursor-pointer flex-col justify-center px-4 text-left text-gray-900 transition-colors hover:bg-gray-100 md:px-5 dark:text-white dark:hover:bg-zinc-900 ${ROW} ${FOCUS} ${CELL}`}
              >
                <span className="text-[14px] leading-tight opacity-70">{isSignUp ? "Have an account?" : "New to Reblet?"}</span>
                <span className="text-lg font-semibold leading-tight">{isSignUp ? "Sign in" : "Create account"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      <p className="mt-4 text-[14px] text-gray-500 dark:text-zinc-400">
        By continuing, you agree to Reblet&apos;s{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-white">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-white">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}
