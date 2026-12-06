"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

// Only same-site paths, so the login page can't be used as an open redirect.
function callbackUrlOr(fallback: string) {
  const raw = new URLSearchParams(window.location.search).get("callbackUrl");
  return raw && /^\/(?![/\\])/.test(raw) ? raw : fallback;
}

export default function LoginPage() {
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
    <main className="min-h-screen bg-white dark:bg-[#0f1113] flex items-center justify-center px-6">
      <div className="w-full max-w-sm flex flex-col items-center">
        <Link href="/" className="flex items-center gap-2.5 mb-8">
          <img
            src="/favicon.png"
            alt="Reblet"
            className="w-10 h-10 rounded-xl"
          />
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100 text-center mb-2">
          {isSignUp
            ? "Create your Reblet account"
            : "Sign in to Reblet"}
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 text-center mb-8">
          {isSignUp
            ? "Sign up and we'll email you when new jobs match your profile."
            : "We'll email you when new jobs match your profile."}
        </p>

        <button
          onClick={() => signIn("google", { callbackUrl: callbackUrlOr("/welcome") })}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer mb-6"
        >
          <svg width="18" height="18" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
          </svg>
          <span className="text-sm font-medium text-gray-700 dark:text-zinc-300">
            Continue with Google
          </span>
        </button>

        <div className="w-full flex items-center gap-4 mb-6">
          <div className="flex-1 h-px bg-gray-200 dark:bg-white/15" />
          <span className="text-xs text-gray-400 dark:text-zinc-500">or</span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-white/15" />
        </div>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          {isSignUp && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-zinc-300 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignUp ? "At least 6 characters" : "Your password"}
              required
              minLength={6}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 text-sm text-gray-800 dark:text-zinc-200 placeholder-gray-400 dark:placeholder-zinc-500 focus:outline-none focus:border-gray-400 dark:focus:border-zinc-500 focus:ring-2 focus:ring-gray-100 dark:focus:ring-white/10 transition-all"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 px-4 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full text-sm font-semibold transition-all cursor-pointer border-2 border-black bg-green-300 text-black shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? "Please wait..."
              : isSignUp
              ? "Create account"
              : "Sign in"}
          </button>
        </form>

        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-6">
          {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
            }}
            className="font-medium text-gray-900 dark:text-zinc-100 hover:underline underline-offset-4 cursor-pointer"
          >
            {isSignUp ? "Sign in" : "Sign up"}
          </button>
        </p>

        <p className="text-xs text-gray-400 dark:text-zinc-500 mt-4 text-center">
          By continuing, you agree to Reblet&apos;s{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-gray-600 dark:hover:text-zinc-300">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-600 dark:hover:text-zinc-300">
            Privacy Policy
          </Link>
        </p>
      </div>
    </main>
  );
}
