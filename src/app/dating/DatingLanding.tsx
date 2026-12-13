"use client";

import { useEffect, useState } from "react";

// The dating start screen's decoration around the real controls: floating hellos, a chat preview and the flag
// strip. All of it is made up to show what the chat is like; none of it stands for people who are online.

// Hellos in other languages float around the start screen like people's cursors, each with its flag: the
// flag is what you see of whoever you meet. They're decoration, not people who are online.
const HELLOS = [
  { flag: "🇧🇷", text: "Oi!", color: "#7c3aed", pos: "left-[2%] top-[10%]", dx: "6px", dy: "-10px", delay: "0s" },
  { flag: "🇨🇦", text: "Hey there", color: "#059669", pos: "right-[1%] top-[18%]", dx: "-8px", dy: "8px", delay: "-2s" },
  { flag: "🇮🇳", text: "Namaste", color: "#ea580c", pos: "bottom-[30%] left-[5%]", dx: "8px", dy: "6px", delay: "-4s" },
  { flag: "🇫🇷", text: "Salut", color: "#2563eb", pos: "bottom-[38%] right-[6%]", dx: "-6px", dy: "-8px", delay: "-1s" },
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
    <div aria-hidden="true" className="mt-16 w-screen select-none overflow-hidden border-y border-white/[0.06] py-4 sm:mt-20">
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
    <div aria-hidden="true" className="mt-14 w-full max-w-4xl select-none sm:mt-16">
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
        <div className="flex h-[340px] flex-col justify-end gap-2 px-5 py-5 sm:h-[380px] sm:px-8">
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
