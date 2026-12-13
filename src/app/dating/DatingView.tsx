"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Gender = "male" | "female";
type Message = { id: string; text: string; mine: boolean };
type Partner = { country: string; gender: Gender };
type State =
  | { status: "idle" | "waiting"; online: number }
  | { status: "chatting"; online: number; partner: Partner; messages: Message[] }
  | { status: "ended"; online: number; endedBy: "you" | "them" };
type Phase = "loading" | "setup" | "waiting" | "chatting" | "ended";

const POLL_MS = 1500;
const TEXT_MAX = 500;
const REASONS = ["Harassment or threats", "Sexual or explicit content", "Spam or scam", "Seems under 18", "Something else"];

// Regional indicator letters make the country's flag emoji; a globe stands in when the country is unknown.
function flag(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

function countryName(code: string) {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

async function api(method: "GET" | "POST", body?: object, after?: string | null): Promise<State | { error: string } | null> {
  const url = method === "GET" && after ? `/api/dating?after=${encodeURIComponent(after)}` : "/api/dating";
  const res = await fetch(url, {
    method,
    cache: "no-store",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  }).catch(() => null);
  if (!res) return null;
  return res.json().catch(() => null);
}

export default function DatingView() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [gender, setGender] = useState<Gender | null>(null);
  const [adult, setAdult] = useState(false);
  const [online, setOnline] = useState(0);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [endedBy, setEndedBy] = useState<"you" | "them" | null>(null);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const phaseRef = useRef<Phase>("loading");
  const lastId = useRef<string | null>(null);
  const polling = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  // Applies a state from the server to the page.
  const apply = useCallback((s: State | { error: string } | null) => {
    if (!s) return;
    if ("error" in s) {
      setError(s.error);
      return;
    }
    setOnline(s.online);
    if (s.status === "chatting") {
      if (phaseRef.current !== "chatting") {
        setMessages([]);
        lastId.current = null;
        setEndedBy(null);
        setReported(false);
        go("chatting");
      }
      setPartner(s.partner);
      if (s.messages.length) {
        lastId.current = s.messages[s.messages.length - 1].id;
        setMessages((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...s.messages.filter((m) => !seen.has(m.id))];
        });
      }
    } else if (s.status === "ended") {
      setEndedBy(s.endedBy);
      go("ended");
    } else if (s.status === "waiting") {
      if (phaseRef.current !== "ended") go("waiting");
    } else if (phaseRef.current === "waiting" || phaseRef.current === "chatting" || phaseRef.current === "loading") {
      go("setup");
    }
  }, []);

  // Picks up a chat already in progress after a refresh.
  useEffect(() => {
    api("GET").then((s) => {
      if (!s || "error" in s || s.status === "idle" || s.status === "ended") {
        if (s && !("error" in s)) setOnline(s.online);
        go("setup");
      } else apply(s);
    });
  }, [apply]);

  // While waiting or chatting, ask the server what's new every 1.5 seconds.
  useEffect(() => {
    if (phase !== "waiting" && phase !== "chatting") return;
    const id = window.setInterval(async () => {
      if (polling.current) return;
      polling.current = true;
      try {
        const s = await api("GET", undefined, phaseRef.current === "chatting" ? lastId.current : null);
        if (phaseRef.current === "waiting" || phaseRef.current === "chatting") apply(s);
      } finally {
        polling.current = false;
      }
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [phase, apply]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, phase]);

  useEffect(() => {
    if (phase === "chatting") inputRef.current?.focus();
  }, [phase]);

  async function start() {
    const fromSetup = phaseRef.current === "setup";
    if (busy || (fromSetup && (!gender || !adult))) return;
    setError("");
    setBusy(true);
    setReporting(false);
    setPartner(null);
    go("waiting");
    const s = await api("POST", fromSetup ? { action: "start", gender, adult } : { action: "start" });
    setBusy(false);
    if (!s || "error" in s) {
      setError(s && "error" in s ? s.error : "Couldn't connect. Check your internet and try again.");
      go("setup");
      return;
    }
    apply(s);
  }

  async function stop() {
    setReporting(false);
    go("setup");
    const s = await api("POST", { action: "leave" });
    if (s && !("error" in s)) setOnline(s.online);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || phaseRef.current !== "chatting") return;
    setDraft("");
    const res = await fetch("/api/dating", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "message", text }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { id?: string; error?: string } | null;
    if (!res?.ok || !data?.id) {
      setError(data?.error ?? "Your message didn't send");
      setDraft(text);
      return;
    }
    setError("");
    // The next poll returns this message too; the id check keeps it from showing twice.
    setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, { id: data.id!, text, mine: true }]));
  }

  async function report(reason: string) {
    setReporting(false);
    const res = await fetch("/api/dating", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "report", reason }),
    }).catch(() => null);
    if (!res?.ok) {
      setError("Couldn't send the report. Try again.");
      return;
    }
    setReported(true);
    if (phaseRef.current === "chatting") {
      setEndedBy("you");
      go("ended");
    }
  }

  const want = gender === "male" ? "women" : gender === "female" ? "men" : "someone";
  const partnerLabel = partner?.gender === "female" ? "Woman" : partner?.gender === "male" ? "Man" : "Stranger";

  if (phase === "loading") {
    return <div className="h-[calc(100dvh-var(--header-h))]" />;
  }

  if (phase === "setup") {
    return (
      <div className="flex min-h-[calc(100dvh-var(--header-h))] w-full items-center justify-center px-5 py-12">
        <div className="w-full max-w-[440px]">
          {online > 0 && <OnlinePill online={online} />}
          <h1 className="mt-6 text-balance text-[44px] font-bold leading-[1.02] tracking-[-0.03em] text-gray-950 sm:text-[52px] dark:text-white">
            Talk to someone <span className="text-rose-500">new.</span>
          </h1>
          <p className="mt-4 text-[17px] leading-relaxed text-gray-500 dark:text-zinc-400">One-on-one with a stranger. No profile, no account, no swiping.</p>

          <p className="mt-10 text-[13px] font-semibold uppercase tracking-[0.08em] text-gray-400 dark:text-zinc-500">Looking for</p>
          {/* Matching pairs opposite sexes, so who you're looking for tells us who you are: Women means male. */}
          <div className="relative mt-3 grid grid-cols-2 rounded-2xl bg-gray-100 p-1 dark:bg-white/[0.06]">
            {gender && (
              <span
                aria-hidden="true"
                className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-white shadow-sm shadow-black/5 transition-transform duration-200 ease-out dark:bg-zinc-700 ${
                  gender === "female" ? "translate-x-full" : ""
                }`}
              />
            )}
            {(["male", "female"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                aria-pressed={gender === g}
                className={`relative z-10 cursor-pointer rounded-xl py-3.5 text-[16px] font-semibold transition-colors ${
                  gender === g ? "text-gray-950 dark:text-white" : "text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {g === "male" ? "Women" : "Men"}
              </button>
            ))}
          </div>

          <label className="mt-5 flex cursor-pointer select-none items-center gap-3">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border border-gray-300 transition-colors peer-checked:border-rose-500 peer-checked:bg-rose-500 peer-focus-visible:ring-2 peer-focus-visible:ring-rose-500/40 dark:border-zinc-600"
            >
              {adult && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            <span className="text-[15px] text-gray-700 dark:text-zinc-300">I&apos;m 18 or older and I&apos;ll be respectful</span>
          </label>

          {error && <p className="mt-4 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

          <button
            type="button"
            onClick={start}
            disabled={!gender || !adult || busy}
            className="mt-8 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-500 text-[17px] font-semibold text-white transition-[background-color,transform] hover:bg-rose-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 dark:disabled:bg-white/[0.06] dark:disabled:text-zinc-600"
          >
            Start dating
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>

          <div className="mt-10 grid grid-cols-3 divide-x divide-gray-100 border-y border-gray-100 py-4 text-center dark:divide-zinc-800 dark:border-zinc-800">
            {[
              ["No account", "Just tap start"],
              ["Flag only", "All they see"],
              ["Report", "Anytime, one tap"],
            ].map(([title, note]) => (
              <div key={title} className="px-2">
                <p className="text-[14px] font-semibold text-gray-900 dark:text-white">{title}</p>
                <p className="mt-0.5 text-[12px] text-gray-500 dark:text-zinc-500">{note}</p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-[12px] leading-relaxed text-gray-400 dark:text-zinc-500">
            The person you match with sees your country&apos;s flag, based on your internet connection. We save chats, your approximate location
            and, if you&apos;re signed in, your account, to keep everyone safe. See our{" "}
            <a href="/privacy" className="underline underline-offset-2 hover:text-gray-600 dark:hover:text-zinc-300">
              privacy policy
            </a>
            .
          </p>
        </div>
      </div>
    );
  }

  if (phase === "waiting") {
    return (
      <div className="flex min-h-[calc(100dvh-var(--header-h))] w-full flex-col items-center justify-center px-5 text-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="absolute h-20 w-20 animate-ping rounded-full border border-rose-500/40"
              style={{ animationDuration: "2.4s", animationDelay: `${i * 0.8}s` }}
            />
          ))}
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg shadow-rose-500/25">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" />
            </svg>
          </span>
        </div>
        <h1 className="mt-8 text-[28px] font-bold tracking-[-0.02em] text-gray-950 dark:text-white">Finding someone…</h1>
        <p className="mt-2 text-[16px] text-gray-500 dark:text-zinc-400">
          Looking for {want}
          {online > 1 ? ` · ${online} online` : ""}
        </p>
        {error && <p className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        <button
          type="button"
          onClick={stop}
          className="mt-8 cursor-pointer rounded-full px-5 py-2.5 text-[15px] font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
        >
          Cancel
        </button>
      </div>
    );
  }

  // Chatting, or a chat that just ended (its messages stay on screen until you move on).
  const ended = phase === "ended";
  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--header-h))] w-full max-w-2xl flex-col">
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[24px] leading-none dark:bg-white/[0.08]" aria-hidden="true">
          {flag(partner?.country ?? "")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold text-gray-950 dark:text-white">
            {partnerLabel}
            {partner?.country ? <span className="font-normal text-gray-500 dark:text-zinc-400"> · {countryName(partner.country)}</span> : null}
          </p>
          {ended ? (
            <p className="text-[13px] text-gray-400 dark:text-zinc-500">Chat ended</p>
          ) : (
            <p className="inline-flex items-center gap-1.5 text-[13px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              Online
            </p>
          )}
        </div>
        {!reported && (
          <button
            type="button"
            onClick={() => setReporting((r) => !r)}
            aria-expanded={reporting}
            className="cursor-pointer rounded-full px-3 py-2 text-[14px] font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-red-400"
          >
            Report
          </button>
        )}
        {!ended && (
          <button
            type="button"
            onClick={stop}
            className="cursor-pointer rounded-full border border-gray-200 px-4 py-2 text-[14px] font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
          >
            End
          </button>
        )}
      </div>

      {reporting && (
        <div className="border-b border-gray-100 bg-gray-50 px-4 py-4 dark:border-zinc-800 dark:bg-white/[0.03]">
          <p className="text-[15px] font-semibold text-gray-950 dark:text-white">Report this person</p>
          <p className="mt-0.5 text-[13px] text-gray-500 dark:text-zinc-400">The chat ends and you won&apos;t be matched with them again.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => report(r)}
                className="cursor-pointer rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-[14px] text-gray-700 transition-colors hover:border-red-400 hover:text-red-600 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-200 dark:hover:border-red-400 dark:hover:text-red-400"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-5">
        <SystemNote>
          You matched with {partnerLabel === "Stranger" ? "a stranger" : `a ${partnerLabel.toLowerCase()}`}
          {partner?.country ? ` from ${countryName(partner.country)}` : ""}. Say hi.
        </SystemNote>
        <div className="mt-4 space-y-1.5">
          {messages.map((m, i) => {
            const nextSame = messages[i + 1]?.mine === m.mine;
            return (
              <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"} ${nextSame ? "" : "pb-1.5"}`}>
                <p
                  className={`max-w-[78%] whitespace-pre-wrap break-words rounded-[20px] px-4 py-2.5 text-[16px] leading-snug ${
                    m.mine
                      ? `bg-rose-500 text-white ${nextSame ? "" : "rounded-br-md"}`
                      : `bg-gray-100 text-gray-900 dark:bg-zinc-800 dark:text-zinc-100 ${nextSame ? "" : "rounded-bl-md"}`
                  }`}
                >
                  {m.text}
                </p>
              </div>
            );
          })}
        </div>
        {ended && (
          <div className="mt-4">
            <SystemNote>
              {reported ? "Reported. You won't be matched with them again." : endedBy === "you" ? "You ended the chat." : `${partnerLabel} left the chat.`}
            </SystemNote>
          </div>
        )}
      </div>

      {error && <p className="px-4 pb-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

      <div className="border-t border-gray-100 px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-zinc-800">
        {ended ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go("setup")}
              className="h-12 cursor-pointer rounded-2xl border border-gray-200 px-5 text-[15px] font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={start}
              className="h-12 flex-1 cursor-pointer rounded-2xl bg-rose-500 text-[16px] font-semibold text-white transition-colors hover:bg-rose-600"
            >
              Find someone new
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="flex items-center gap-2">
            <button
              type="button"
              onClick={start}
              title="End this chat and meet someone else"
              className="h-12 shrink-0 cursor-pointer rounded-full border border-gray-200 px-4 text-[15px] font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              Next
            </button>
            <div className="flex h-12 min-w-0 flex-1 items-center rounded-full border border-gray-200 bg-gray-50 transition-colors focus-within:border-rose-400 dark:border-zinc-700 dark:bg-white/[0.04] dark:focus-within:border-rose-500">
              <input
                ref={inputRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={TEXT_MAX}
                placeholder="Message"
                aria-label="Message"
                className="h-full min-w-0 flex-1 bg-transparent pl-4 text-[16px] text-gray-900 outline-none placeholder:text-gray-400 dark:text-white dark:placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send"
                className="mr-1 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-rose-500 text-white transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-gray-300 dark:disabled:text-zinc-600"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
                </svg>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function OnlinePill({ online }: { online: number }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-1 text-[13px] font-medium text-gray-600 dark:border-zinc-800 dark:text-zinc-400">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      </span>
      {online} online now
    </span>
  );
}

function SystemNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="mx-auto w-fit max-w-full rounded-full bg-gray-100 px-3.5 py-1.5 text-center text-[13px] text-gray-500 dark:bg-white/[0.06] dark:text-zinc-400">
      {children}
    </p>
  );
}
