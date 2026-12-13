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

// When the keyboard opens, iPhone Safari keeps the page its full height and scrolls it up instead, which
// pushes the chat's header and messages off the top. During a chat this keeps the chat exactly as tall as the
// visible area, so there is nothing to scroll and the header stays put above the keyboard, like a chat app.
function useVisibleHeight(active: boolean) {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const update = () => {
      setHeight(vv.height);
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("scroll", update);
    update();
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update);
      setHeight(null);
    };
  }, [active]);
  return height;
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
  // Set when Start is tapped before picking who you're looking for or confirming your age, to point at what's missing.
  const [nudge, setNudge] = useState(false);

  const phaseRef = useRef<Phase>("loading");
  const lastId = useRef<string | null>(null);
  const polling = useRef(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleHeight = useVisibleHeight(phase === "chatting" || phase === "ended");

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
    if (busy) return;
    if (fromSetup && (!gender || !adult)) {
      setNudge(true);
      return;
    }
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
    const missing = !gender ? "Pick who you're looking for first" : !adult ? "Confirm you're 18 or older first" : "";
    return (
      <div className="flex w-full flex-col items-center overflow-hidden px-5 pb-16">
        <div className="relative flex w-full max-w-6xl flex-col items-center pt-8 text-center sm:pt-16 lg:pt-20">
          <HelloTags />
          <HelloRow />
          {online > 0 && <OnlinePill online={online} />}
          <h1 className="mt-5 font-dating-serif text-[56px] font-normal leading-[0.95] tracking-[-0.02em] text-white sm:mt-7 sm:text-[96px] lg:text-[116px]">
            Talk to <br className="sm:hidden" />
            someone <em className="text-rose-400">new</em>
          </h1>
          <p className="mt-6 max-w-[34rem] text-balance text-[17px] leading-relaxed text-zinc-400 sm:text-[20px]">
            A private one-on-one chat with a stranger. No account, no profile. All they see is your country&apos;s flag.
          </p>

          {/* Matching pairs opposite sexes, so who you're looking for tells us who you are: Women means male. */}
          <div
            className={`mt-10 inline-flex items-center rounded-full border bg-white/[0.04] p-1.5 transition-colors ${
              nudge && !gender ? "border-rose-400/70" : "border-white/10"
            }`}
          >
            <span className="pr-2 pl-4 text-[15px] text-zinc-500">Looking for</span>
            {(["male", "female"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                aria-pressed={gender === g}
                className={`h-11 cursor-pointer rounded-full px-5 text-[16px] font-semibold transition-colors ${
                  gender === g ? "bg-white text-gray-950" : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                {g === "male" ? "Women" : "Men"}
              </button>
            ))}
          </div>

          <label className="mt-5 flex cursor-pointer select-none items-center gap-2.5">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="peer sr-only" />
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-checked:border-white peer-checked:bg-white peer-focus-visible:ring-2 peer-focus-visible:ring-white/40 ${
                nudge && gender && !adult ? "border-rose-400" : "border-zinc-600"
              }`}
            >
              {adult && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            <span className="text-[15px] text-zinc-400">I&apos;m 18 or older and I&apos;ll be respectful</span>
          </label>

          {error && <p className="mt-4 text-sm font-medium text-red-400">{error}</p>}

          <button
            type="button"
            onClick={start}
            disabled={busy}
            className="mt-8 flex h-14 cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-white px-8 text-[17px] font-semibold text-gray-950 shadow-[0_0_0_6px_rgba(255,255,255,0.06)] transition-[background-color,transform] hover:bg-zinc-200 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            Start dating
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
          <p aria-live="polite" className={`mt-4 text-[14px] ${nudge && missing ? "font-medium text-rose-400" : "text-zinc-500"}`}>
            {nudge && missing ? missing : "Free · No sign up · Report anyone, anytime"}
          </p>
        </div>

        <FlagStrip />
        <ChatPreview />

        <p className="mt-12 max-w-md text-center text-[12px] leading-relaxed text-zinc-600">
          Your country comes from your internet connection. We save chats, your approximate location and, if you&apos;re signed in, your
          account, to keep everyone safe.{" "}
          <a href="/privacy" className="underline underline-offset-2 hover:text-zinc-400">
            Privacy policy
          </a>
        </p>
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
        <h1 className="mt-8 font-dating-serif text-[44px] font-normal leading-none tracking-[-0.01em] text-gray-950 dark:text-white">
          Finding someone<em className="text-rose-400">…</em>
        </h1>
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
    <div
      className="mx-auto flex h-[calc(100dvh-var(--header-h))] w-full max-w-2xl flex-col"
      style={visibleHeight ? { height: `calc(${visibleHeight}px - var(--header-h))` } : undefined}
    >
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

// Hellos in other languages float around the start screen like people's cursors, each with its flag: the
// flag is what you see of whoever you meet. They're decoration, not people who are online.
const HELLOS = [
  { flag: "🇧🇷", text: "Oi!", color: "#7c3aed", pos: "left-[2%] top-[10%]", dx: "6px", dy: "-10px", delay: "0s" },
  { flag: "🇨🇦", text: "Hey there", color: "#059669", pos: "right-[1%] top-[18%]", dx: "-8px", dy: "8px", delay: "-2s" },
  { flag: "🇮🇳", text: "Namaste", color: "#ea580c", pos: "bottom-[30%] left-[5%]", dx: "8px", dy: "6px", delay: "-4s" },
  { flag: "🇫🇷", text: "Salut", color: "#2563eb", pos: "bottom-[38%] right-[6%]", dx: "-6px", dy: "-8px", delay: "-1s" },
  { flag: "🇯🇵", text: "Konnichiwa", color: "#db2777", pos: "bottom-[6%] left-[12%]", dx: "10px", dy: "-6px", delay: "-3s" },
  { flag: "🇲🇽", text: "¡Hola!", color: "#ca8a04", pos: "bottom-[12%] right-[13%]", dx: "-10px", dy: "6px", delay: "-5s" },
];

function HelloTags() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
      {HELLOS.map((h, i) => (
        <div
          key={h.flag}
          className={`animate-drift absolute flex flex-col ${i % 2 ? "items-end" : "items-start"} ${h.pos} max-lg:hidden`}
          style={{ ["--dx" as string]: h.dx, ["--dy" as string]: h.dy, animationDelay: h.delay }}
        >
          <HelloTag flag={h.flag} text={h.text} color={h.color} flip={i % 2 === 1} />
        </div>
      ))}
    </div>
  );
}

function HelloTag({ flag, text, color, flip }: { flag: string; text: string; color: string; flip?: boolean }) {
  return (
    <>
      <svg width="20" height="20" viewBox="0 0 24 24" className={flip ? "-scale-x-100" : ""}>
        <path d="M4 3l16 7-7 2.5L10.5 20z" fill={color} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
      <span
        className={`mt-0.5 ${flip ? "mr-4" : "ml-4"} inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold whitespace-nowrap text-white sm:text-[14px]`}
        style={{ backgroundColor: color }}
      >
        <span className="text-[15px] leading-none">{flag}</span>
        {text}
      </span>
    </>
  );
}

// Below laptop widths there's no room around the headline, so two of the tags sit in a row above it instead.
function HelloRow() {
  return (
    <div aria-hidden="true" className="pointer-events-none mb-2 flex w-full max-w-xl select-none items-start justify-between lg:hidden">
      {HELLOS.slice(0, 2).map((h, i) => (
        <div
          key={h.flag}
          className={`animate-drift flex flex-col ${i % 2 ? "mt-6 items-end" : "items-start"}`}
          style={{ ["--dx" as string]: h.dx, ["--dy" as string]: h.dy, animationDelay: h.delay }}
        >
          <HelloTag flag={h.flag} text={h.text} color={h.color} flip={i % 2 === 1} />
        </div>
      ))}
    </div>
  );
}

// A slow, endless strip of flags: the countries people can meet each other from.
const STRIP = ["🇺🇸", "🇮🇳", "🇧🇷", "🇬🇧", "🇨🇦", "🇩🇪", "🇫🇷", "🇯🇵", "🇲🇽", "🇳🇬", "🇵🇭", "🇦🇺", "🇪🇸", "🇮🇹", "🇰🇷", "🇹🇷", "🇿🇦", "🇸🇪", "🇦🇷", "🇮🇩"];

function FlagStrip() {
  return (
    <div aria-hidden="true" className="mt-16 w-screen select-none overflow-hidden border-y border-white/[0.06] py-4 sm:mt-24">
      <div className="animate-marquee flex w-max gap-3 [animation-duration:45s]">
        {[...STRIP, ...STRIP].map((f, i) => (
          <span key={i} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-[24px] leading-none">
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

// What a chat looks like: a made-up conversation that types itself out, again and again, under the start button.
const PREVIEW: { me: boolean; text: string }[] = [
  { me: false, text: "hiii 👋 where are you from?" },
  { me: true, text: "Toronto! you're in Japan?" },
  { me: false, text: "yes, Osaka 🇯🇵 it's 3am here lol" },
  { me: true, text: "night owl. what keeps you up?" },
  { me: false, text: "honestly? talking to strangers on Reblet 😅" },
];

function ChatPreview() {
  const [shown, setShown] = useState(0);
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    // With reduced motion the whole conversation shows at once, without looping.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let step = 0;
    let timer: number;
    const next = () => {
      if (step >= PREVIEW.length) {
        timer = window.setTimeout(() => {
          step = 0;
          setShown(0);
          next();
        }, 4000);
        return;
      }
      setTyping(true);
      timer = window.setTimeout(() => {
        setTyping(false);
        step += 1;
        setShown(step);
        timer = window.setTimeout(next, 900);
      }, 1300);
    };
    timer = window.setTimeout(still ? () => setShown(PREVIEW.length) : next, still ? 0 : 600);
    return () => window.clearTimeout(timer);
  }, []);
  const nextIsMine = PREVIEW[shown]?.me;

  return (
    <div aria-hidden="true" className="mt-14 w-full max-w-3xl select-none sm:mt-20">
      <p className="mb-4 text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-zinc-500">What a chat looks like</p>
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#16181b] shadow-2xl shadow-black/50">
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.06] text-[22px] leading-none">🇯🇵</span>
          <div className="text-left">
            <p className="text-[15px] font-semibold text-white">
              Woman <span className="font-normal text-zinc-500">· Japan</span>
            </p>
            <p className="flex items-center gap-1.5 text-[13px] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Online
            </p>
          </div>
          <span className="ml-auto rounded-full border border-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-zinc-300">End</span>
        </div>
        <div className="flex h-[320px] flex-col justify-end gap-2 px-5 py-5 sm:h-[300px]">
          {PREVIEW.slice(0, shown).map((m, i) => (
            <p
              key={i}
              className={`animate-pop-in max-w-[78%] rounded-[20px] px-4 py-2.5 text-left text-[15px] leading-snug ${
                m.me ? "self-end rounded-br-md bg-rose-500 text-white" : "self-start rounded-bl-md bg-white/[0.08] text-zinc-100"
              }`}
            >
              {m.text}
            </p>
          ))}
          {typing && (
            <span className={`flex gap-1 rounded-[20px] px-4 py-3.5 ${nextIsMine ? "self-end bg-rose-500/80" : "self-start bg-white/[0.08]"}`}>
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/70" style={{ animationDelay: `${d * 0.15}s` }} />
              ))}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-3">
          <span className="rounded-full border border-white/10 px-4 py-2.5 text-[14px] font-semibold text-zinc-300">Next</span>
          <span className="flex-1 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-left text-[14px] text-zinc-500">Message</span>
        </div>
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
