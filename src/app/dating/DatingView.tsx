"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Gender = "male" | "female";
type Message = { id: string; text: string; mine: boolean };
type Partner = { country: string; gender: Gender; city: string };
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
  if (!code) return "somewhere";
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
  const [shareCity, setShareCity] = useState(false);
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
    const s = await api("POST", fromSetup ? { action: "start", gender, adult, shareCity } : { action: "start" });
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

  if (phase === "loading") {
    return <div className="h-[calc(100dvh-var(--header-h))]" />;
  }

  if (phase === "setup") {
    return (
      <div className="flex min-h-[calc(100dvh-var(--header-h))] w-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Meet someone new</h1>
          <p className="mt-2 text-gray-500 dark:text-zinc-400">A private 1-on-1 chat with a stranger. No sign up needed.</p>
          {online > 0 && (
            <p className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {online} {online === 1 ? "person" : "people"} here now
            </p>
          )}

          <div className="mt-8">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">I am</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["male", "female"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGender(g)}
                  aria-pressed={gender === g}
                  className={`cursor-pointer rounded-xl border px-4 py-3 font-semibold transition-colors ${
                    gender === g
                      ? "border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
                      : "border-gray-200 text-gray-700 hover:border-gray-300 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-500"
                  }`}
                >
                  {g === "male" ? "Male" : "Female"}
                </button>
              ))}
            </div>
            {gender && <p className="mt-2 text-sm text-gray-500 dark:text-zinc-400">You&apos;ll be matched with {want} only.</p>}
          </div>

          <label className="mt-6 flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-gray-200 p-4 dark:border-zinc-700">
            <span>
              <span className="block font-semibold text-gray-900 dark:text-white">Show my city</span>
              <span className="mt-0.5 block text-sm text-gray-500 dark:text-zinc-400">Cities are shown only when you both turn this on.</span>
            </span>
            <input type="checkbox" checked={shareCity} onChange={(e) => setShareCity(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-rose-500" />
          </label>

          <label className="mt-3 flex cursor-pointer items-start gap-3 p-1">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-rose-500" />
            <span className="text-sm text-gray-700 dark:text-zinc-300">I&apos;m 18 or older and I&apos;ll be respectful.</span>
          </label>

          {error && <p className="mt-4 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

          <button
            type="button"
            onClick={start}
            disabled={!gender || !adult || busy}
            className="mt-6 w-full cursor-pointer rounded-full bg-rose-500 py-3.5 text-lg font-bold text-white transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Start dating
          </button>

          <p className="mt-4 text-xs leading-relaxed text-gray-400 dark:text-zinc-500">
            The person you match with sees your country&apos;s flag, based on your internet connection. Chats are deleted when they end. Report
            anyone who makes you uncomfortable.
          </p>
        </div>
      </div>
    );
  }

  if (phase === "waiting") {
    return (
      <div className="flex min-h-[calc(100dvh-var(--header-h))] w-full flex-col items-center justify-center gap-4 px-4 text-center">
        <span className="relative flex h-4 w-4">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-4 w-4 rounded-full bg-rose-500" />
        </span>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Finding someone for you…</h1>
        <p className="text-gray-500 dark:text-zinc-400">
          Looking for {want}. {online > 1 ? `${online} people are here now.` : "It can take a moment."}
        </p>
        {error && <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        <button
          type="button"
          onClick={stop}
          className="mt-2 cursor-pointer rounded-full border border-gray-200 px-6 py-2.5 font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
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
        <span className="text-3xl leading-none" aria-hidden="true">
          {flag(partner?.country ?? "")}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-gray-900 dark:text-white">
            {partner?.gender === "female" ? "Woman" : partner?.gender === "male" ? "Man" : "Stranger"} from {countryName(partner?.country ?? "")}
          </p>
          <p className="truncate text-sm text-gray-500 dark:text-zinc-400">{partner?.city ? partner.city : ended ? "Chat ended" : "Say hi 👋"}</p>
        </div>
        {!reported && (
          <button
            type="button"
            onClick={() => setReporting((r) => !r)}
            className="cursor-pointer rounded-full px-3 py-2 text-sm font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-red-400"
          >
            Report
          </button>
        )}
        {!ended && (
          <button
            type="button"
            onClick={stop}
            className="cursor-pointer rounded-full px-3 py-2 text-sm font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            Stop
          </button>
        )}
      </div>

      {reporting && (
        <div className="border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">What happened?</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => report(r)}
                className="cursor-pointer rounded-full border border-gray-200 px-3 py-1.5 text-sm text-gray-700 transition-colors hover:border-red-400 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-red-400 dark:hover:text-red-400"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        <p className="pb-2 text-center text-sm text-gray-400 dark:text-zinc-500">You&apos;re now chatting with a stranger. Be kind.</p>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 ${
                m.mine ? "rounded-br-md bg-rose-500 text-white" : "rounded-bl-md bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-zinc-100"
              }`}
            >
              {m.text}
            </p>
          </div>
        ))}
        {ended && (
          <p className="pt-2 text-center text-sm font-medium text-gray-500 dark:text-zinc-400">
            {reported ? "Thanks for reporting. You won't be matched with them again." : endedBy === "you" ? "You left the chat." : "Stranger left the chat."}
          </p>
        )}
      </div>

      {error && <p className="px-4 pb-2 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

      <div className="border-t border-gray-100 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-zinc-800">
        {ended ? (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => go("setup")}
              className="cursor-pointer rounded-full border border-gray-200 px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={start}
              className="flex-1 cursor-pointer rounded-full bg-rose-500 py-3 font-bold text-white transition-colors hover:bg-rose-600"
            >
              Next person
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="flex gap-2">
            <button
              type="button"
              onClick={start}
              title="End this chat and meet someone else"
              className="cursor-pointer rounded-full border border-gray-200 px-4 font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]"
            >
              Next
            </button>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={TEXT_MAX}
              placeholder="Type a message"
              aria-label="Message"
              className="min-w-0 flex-1 rounded-full border border-gray-200 bg-transparent px-4 py-3 text-gray-900 outline-none focus:border-rose-400 dark:border-zinc-700 dark:text-white"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="cursor-pointer rounded-full bg-rose-500 px-5 font-bold text-white transition-colors hover:bg-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Send
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
