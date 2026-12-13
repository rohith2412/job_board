"use client";

import { useEffect, useState } from "react";

// The dating start screen's decoration and sections around the real controls: floating hellos and stickers,
// the flag strip, a chat preview, how it works, what you get and a closing call to start. All of it is made up
// to show what the chat is like; none of it stands for people who are online.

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

export function HelloTags() {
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
export function HelloRow() {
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

// A slow, endless strip of colored chips, a flag and a word each: the countries people can meet each other from.
const STRIP = ["🇺🇸", "🇮🇳", "🇧🇷", "🇬🇧", "🇨🇦", "🇩🇪", "🇫🇷", "🇯🇵", "🇲🇽", "🇳🇬", "🇵🇭", "🇦🇺", "🇪🇸", "🇮🇹", "🇰🇷", "🇹🇷", "🇿🇦", "🇸🇪", "🇦🇷", "🇮🇩"];

const TINTS = ["#4c1d95", "#065f46", "#9a3412", "#1e3a8a", "#9f1239", "#155e75", "#854d0e", "#6b21a8"];
const SAYS = ["hey", "hi!", "hola", "oi", "salut", "ciao", "hallo", "namaste", "hej", "merhaba"];

export function FlagStrip() {
  return (
    <div aria-hidden="true" className="mt-16 w-screen select-none overflow-hidden border-y border-white/[0.06] py-4 sm:mt-24">
      <div className="animate-marquee flex w-max gap-3 [animation-duration:45s]">
        {[...STRIP, ...STRIP].map((f, i) => (
          <span
            key={i}
            className="flex h-12 shrink-0 items-center gap-2 rounded-full pr-4 pl-1.5 text-[14px] font-semibold text-white/90"
            style={{ backgroundColor: TINTS[i % TINTS.length] }}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/25 text-[20px] leading-none">{f}</span>
            {SAYS[i % SAYS.length]}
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

export function ChatPreview() {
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
      <div className="relative">
        <Sticker emoji="❤️" color="#e11d48" className="-top-6 -left-6 rotate-[-12deg] sm:-left-10" size={56} />
        <Sticker emoji="😂" color="#ca8a04" className="top-1/3 -right-5 rotate-[10deg] sm:-right-10" size={52} delay="-2s" />
        <Sticker emoji="🔥" color="#ea580c" className="-bottom-6 left-[18%] rotate-[8deg]" size={48} delay="-4s" />
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#16181b] shadow-2xl shadow-black/50">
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
    </div>
  );
}

// A round emoji sticker in a solid color that drifts in place.
export function Sticker({ emoji, color, className, size = 52, delay = "0s" }: { emoji: string; color: string; className: string; size?: number; delay?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`animate-drift pointer-events-none absolute z-10 flex select-none items-center justify-center rounded-2xl border-4 border-[#0f1113] leading-none shadow-lg shadow-black/40 ${className}`}
      style={{ width: size, height: size, backgroundColor: color, fontSize: size * 0.5, animationDelay: delay, ["--dx" as string]: "4px", ["--dy" as string]: "-8px" }}
    >
      {emoji}
    </span>
  );
}

// Stickers around the headline, on wide screens only.
export function HeroStickers() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 max-lg:hidden">
      <Sticker emoji="💬" color="#7c3aed" className="top-[2%] left-[30%] rotate-[-10deg]" size={50} delay="-1s" />
      <Sticker emoji="🌍" color="#0891b2" className="top-[4%] right-[28%] rotate-[8deg]" size={54} delay="-3s" />
      <Sticker emoji="✨" color="#ca8a04" className="bottom-[2%] left-[26%] rotate-[6deg]" size={44} delay="-5s" />
      <Sticker emoji="❤️" color="#e11d48" className="right-[25%] bottom-[4%] rotate-[-8deg]" size={48} delay="-2s" />
    </div>
  );
}

// A bright bar across the top of the start screen.
export function LaunchBar() {
  return (
    <div className="flex w-screen items-center justify-center gap-3 bg-[#facc15] px-4 py-2.5 text-[14px] font-semibold text-gray-950 sm:text-[15px]">
      <span className="rounded-md bg-gray-950 px-2 py-0.5 text-[12px] font-bold tracking-wide text-[#facc15] uppercase">New</span>
      <span className="truncate sm:hidden">Meet someone from anywhere. Free.</span>
      <span className="truncate max-sm:hidden">Dating on Reblet: meet someone from anywhere. Free, no sign up.</span>
    </div>
  );
}

function SectionTitle({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="text-center">
      <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{kicker}</p>
      <h2 className="mt-3 font-dating-serif text-[40px] leading-[1.02] tracking-[-0.01em] text-white sm:text-[56px]">{children}</h2>
    </div>
  );
}

// Three steps, each a card with a small colored picture of that step.
export function HowItWorks() {
  return (
    <section className="mt-24 w-full max-w-5xl sm:mt-32">
      <SectionTitle kicker="How it works">
        Three taps to <em className="text-rose-400">hello</em>
      </SectionTitle>
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <StepCard n="1" color="#7c3aed" title="Pick who you're looking for" text="Women or men. That's the whole profile.">
          <div className="flex items-center gap-1 rounded-full bg-black/25 p-1 text-[14px] font-semibold">
            <span className="rounded-full bg-white px-4 py-2 text-gray-950">Women</span>
            <span className="px-4 py-2 text-white/80">Men</span>
          </div>
        </StepCard>
        <StepCard n="2" color="#059669" title="Get matched in seconds" text="We pair you with someone new, from your country first.">
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="absolute h-full w-full animate-ping rounded-full border-2 border-white/40" style={{ animationDuration: "2.4s" }} />
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[30px] leading-none">🇧🇷</span>
          </div>
        </StepCard>
        <StepCard n="3" color="#e11d48" title="Say hi" text="Chat one-on-one. Tap Next to meet someone else.">
          <div className="flex w-full max-w-[200px] flex-col gap-1.5 text-[14px]">
            <span className="self-start rounded-2xl rounded-bl-md bg-white px-3 py-1.5 text-gray-900">hey! 👋</span>
            <span className="self-end rounded-2xl rounded-br-md bg-black/30 px-3 py-1.5 text-white">hi from Lisbon</span>
          </div>
        </StepCard>
      </div>
    </section>
  );
}

function StepCard({ n, color, title, text, children }: { n: string; color: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#16181b] text-left">
      <div className="relative flex h-44 items-center justify-center" style={{ backgroundColor: color }}>
        <span className="absolute top-4 left-4 flex h-8 w-8 items-center justify-center rounded-full bg-black/25 text-[14px] font-bold text-white">{n}</span>
        {children}
      </div>
      <div className="p-5">
        <h3 className="text-[18px] font-semibold text-white">{title}</h3>
        <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">{text}</p>
      </div>
    </div>
  );
}

const PERKS = [
  { emoji: "🕶️", color: "#7c3aed", title: "Anonymous", text: "No name, no photo, no profile." },
  { emoji: "🏳️", color: "#0891b2", title: "Just a flag", text: "They see your country, nothing else." },
  { emoji: "🛡️", color: "#059669", title: "One-tap report", text: "Report anyone. You won't meet them again." },
  { emoji: "📱", color: "#ea580c", title: "Any device", text: "Phone or laptop. Nothing to install." },
];

// What you get, as four tiles with colored icons.
export function Perks() {
  return (
    <section className="mt-24 w-full max-w-5xl sm:mt-32">
      <SectionTitle kicker="Why people like it">
        Simple, private, <em className="text-rose-400">human</em>
      </SectionTitle>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {PERKS.map((p) => (
          <div key={p.title} className="rounded-3xl border border-white/10 bg-[#16181b] p-5 text-left">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-[24px] leading-none" style={{ backgroundColor: p.color }}>
              {p.emoji}
            </span>
            <h3 className="mt-4 text-[17px] font-semibold text-white">{p.title}</h3>
            <p className="mt-1 text-[14px] leading-relaxed text-zinc-400">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// A big rose block at the bottom that takes you back up to the start controls.
export function ClosingCall({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative mt-24 w-full max-w-5xl overflow-hidden rounded-[32px] bg-rose-500 px-6 py-14 text-center sm:mt-32 sm:py-20">
      <Sticker emoji="👋" color="#facc15" className="top-6 left-6 rotate-[-10deg] max-sm:hidden" size={60} />
      <Sticker emoji="💌" color="#7c3aed" className="right-8 bottom-8 rotate-[10deg] max-sm:hidden" size={56} delay="-3s" />
      <h2 className="font-dating-serif text-[44px] leading-[1] tracking-[-0.01em] text-white sm:text-[72px]">
        Someone out there <br className="max-sm:hidden" />
        is about to say <em>hi</em>
      </h2>
      <p className="mx-auto mt-5 max-w-md text-[17px] text-white/85">It takes three taps, and you can leave any chat whenever you like.</p>
      <button
        type="button"
        onClick={onStart}
        className="mt-8 inline-flex h-14 cursor-pointer items-center gap-2.5 rounded-xl bg-white px-8 text-[17px] font-semibold text-gray-950 transition-transform hover:scale-[1.02] active:scale-[0.98]"
      >
        Start dating
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </button>
    </section>
  );
}
