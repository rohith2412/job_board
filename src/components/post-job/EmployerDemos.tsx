"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// Small working examples of the employer dashboard for /employers: an applicant board that moves people
// through stages, a role's views and Apply clicks coming in, and the two ways candidates can apply.
// They play on their own while on screen, stop when the visitor clicks one, and stay still for anyone who
// has asked their device for less motion.

// ---- Shared helpers ------------------------------------------------------------------------------------

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeMotion(cb: () => void) {
  const m = window.matchMedia(REDUCE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
export function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCE).matches, () => false);
}

// Whether the element is on screen now, and whether it has been at all.
export function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [state, setState] = useState({ visible: false, seen: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setState((s) => ({ visible: e.isIntersecting, seen: s.seen || e.isIntersecting })), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, state.visible, state.seen] as const;
}

// Runs `tick` every `ms` while `on`.
export function useTicker(on: boolean, ms: number, tick: () => void) {
  const saved = useRef(tick);
  useEffect(() => {
    saved.current = tick;
  });
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => saved.current(), ms);
    return () => clearInterval(id);
  }, [on, ms]);
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// A number whose digits roll into place, and slide when it changes.
export function Odometer({ value }: { value: number }) {
  const text = value.toLocaleString("en-US");
  return (
    <span className="inline-flex tabular-nums">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex">
        {text.split("").map((ch, i) => {
          const fromRight = text.length - i;
          return /\d/.test(ch) ? (
            <span key={fromRight} className="inline-block h-[1em] overflow-hidden leading-none">
              <span className="odo-col flex flex-col" style={{ transform: `translateY(-${Number(ch)}em)`, animationDelay: `${i * 70}ms` }}>
                {DIGITS.map((d) => (
                  <span key={d} className="h-[1em] leading-none">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`sep-${fromRight}`} className="leading-none">
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
}

// The framed card the page's other examples sit in.
export function DemoFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="rounded-3xl border border-gray-200 bg-gray-50 p-2 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="rounded-[20px] border border-gray-200 bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-[#0f1113]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-zinc-500">{label}</span>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-white/10 dark:text-zinc-400">Example</span>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---- Applicant board -----------------------------------------------------------------------------------

const STAGES = ["New", "Reviewing", "Shortlisted", "Hired"] as const;
const PEOPLE = [
  { id: "maya", name: "Maya C.", role: "SWE Intern", tone: "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300" },
  { id: "leo", name: "Leo M.", role: "SWE Intern", tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300" },
  { id: "priya", name: "Priya S.", role: "New Grad", tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" },
  { id: "sam", name: "Sam O.", role: "SWE Intern", tone: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" },
  { id: "ana", name: "Ana R.", role: "New Grad", tone: "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300" },
  { id: "jon", name: "Jon K.", role: "Data Intern", tone: "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300" },
];
const START: Record<string, number> = { maya: 0, leo: 0, priya: 1, sam: 1, ana: 2, jon: 0 };
// Who moves forward on each beat; then the board starts over.
const SCRIPT = ["maya", "priya", "ana", "leo", "maya", "jon", "priya", "sam"];

export function PipelineDemo() {
  const [ref, visible] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [board, setBoard] = useState({ stages: START, step: 0, moved: "" });
  const holdBeats = useRef(0); // beats to wait after the visitor moves someone

  useTicker(visible && !reduced, 1700, () => {
    if (holdBeats.current > 0) {
      holdBeats.current -= 1;
      return;
    }
    setBoard((b) => {
      if (b.step >= SCRIPT.length + 1) return { stages: START, step: 0, moved: "" }; // a beat to look, then reset
      if (b.step === SCRIPT.length) return { ...b, step: b.step + 1, moved: "" };
      const id = SCRIPT[b.step];
      return { stages: { ...b.stages, [id]: Math.min(3, b.stages[id] + 1) }, step: b.step + 1, moved: id };
    });
  });

  function move(id: string) {
    holdBeats.current = 4;
    setBoard((b) => ({ ...b, stages: { ...b.stages, [id]: (b.stages[id] + 1) % STAGES.length }, moved: id }));
  }

  return (
    <div ref={ref}>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGES.map((stage, si) => {
          const here = PEOPLE.filter((p) => board.stages[p.id] === si);
          return (
            <div key={stage} className="rounded-xl bg-gray-50 p-2 dark:bg-white/[0.04]">
              <p className="flex items-center justify-between px-1 pb-2 text-xs font-semibold text-gray-500 dark:text-zinc-400">
                {stage}
                <span className="tabular-nums text-gray-400 dark:text-zinc-500">{here.length}</span>
              </p>
              <ul className="flex min-h-[7.5rem] flex-col gap-1.5">
                {here.map((p) => (
                  <li key={`${p.id}-${si}`} className="animate-pop-in">
                    <button
                      type="button"
                      onClick={() => move(p.id)}
                      title={`Move ${p.name} to ${STAGES[(si + 1) % STAGES.length]}`}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border bg-white p-1.5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-[border-color,box-shadow] hover:border-gray-300 dark:bg-[#0f1113] dark:hover:border-white/25 ${
                        board.moved === p.id ? "border-green-400 ring-2 ring-green-400/30 dark:border-green-500/60" : "border-gray-200 dark:border-white/10"
                      }`}
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${p.tone}`}>{p.name.charAt(0)}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-gray-900 dark:text-zinc-100">{p.name}</span>
                        <span className="block truncate text-[11px] text-gray-400 dark:text-zinc-500">{p.role}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-gray-400 dark:text-zinc-500">Click someone to move them to the next stage.</p>
    </div>
  );
}

// ---- A role's numbers ----------------------------------------------------------------------------------

const VIEWS = [12, 18, 15, 22, 30, 26, 19, 34, 41, 38, 29, 45, 52, 47];
const CLICKS = [1, 2, 2, 3, 4, 3, 2, 5, 6, 5, 4, 6, 8, 6];

export function RoleStatsDemo() {
  const [ref, visible, seen] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [data, setData] = useState({ views: VIEWS, clicks: CLICKS, bump: 0 });
  const [hover, setHover] = useState<number | null>(null);

  // New visitors keep arriving on today's bar.
  useTicker(visible && !reduced, 2200, () =>
    setData((d) => {
      const last = d.views.length - 1;
      const views = [...d.views];
      const clicks = [...d.clicks];
      views[last] += 1 + (Math.random() < 0.4 ? 1 : 0);
      if (Math.random() < 0.3) clicks[last] += 1;
      if (views[last] > 70) return { views: VIEWS, clicks: CLICKS, bump: d.bump + 1 };
      return { views, clicks, bump: d.bump + 1 };
    })
  );

  const max = Math.max(...data.views, 60);
  const total = data.views.reduce((a, b) => a + b, 0);
  const totalClicks = data.clicks.reduce((a, b) => a + b, 0);
  const dayLabel = (i: number) => {
    const ago = data.views.length - 1 - i;
    return ago === 0 ? "Today" : ago === 1 ? "Yesterday" : `${ago} days ago`;
  };

  return (
    <div ref={ref}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">Backend Engineering Intern</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-gray-500 dark:text-zinc-400">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
            Live · last 14 days
          </p>
        </div>
        <div className="flex shrink-0 gap-5 sm:text-right">
          <div>
            <p className="text-[11px] text-gray-400 dark:text-zinc-500">Views</p>
            <p className="text-xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">{seen ? <Odometer value={total} /> : <span className="opacity-0">0</span>}</p>
          </div>
          <div>
            <p className="text-[11px] text-gray-400 dark:text-zinc-500">Apply clicks</p>
            <p className="text-xl font-bold tracking-tight text-gray-900 dark:text-zinc-100">{seen ? <Odometer value={totalClicks} /> : <span className="opacity-0">0</span>}</p>
          </div>
        </div>
      </div>

      <p className="mt-4 h-4 text-xs tabular-nums text-gray-500 dark:text-zinc-400">
        {seen && hover !== null ? `${dayLabel(hover)}: ${data.views[hover]} views, ${data.clicks[hover]} Apply clicks` : ""}
      </p>
      <div className="mt-2 flex h-32 items-end gap-1.5" onMouseLeave={() => setHover(null)}>
        {seen &&
          data.views.map((v, i) => {
            const last = i === data.views.length - 1;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${dayLabel(i)}: ${v} views`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={() => setHover(i)}
                className="relative flex h-full flex-1 cursor-default items-end"
              >
                {last && data.bump > 0 && (
                  <span key={data.bump} className="animate-pop-in absolute -top-1 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-green-600 dark:text-green-400">
                    +1
                  </span>
                )}
                <span
                  className={`animate-bar-grow flex w-full flex-col justify-end overflow-hidden rounded-t-[4px] transition-[height,background-color] duration-500 ${
                    hover === i ? "bg-green-500" : last ? "bg-green-400" : "bg-green-200 dark:bg-green-500/40"
                  }`}
                  style={{ height: `${(v / max) * 82}%`, animationDelay: `${i * 45}ms` }}
                >
                  {/* Apply clicks, as the darker part of each bar */}
                  <span className="block w-full bg-green-600/70 dark:bg-green-400/70" style={{ height: `${(data.clicks[i] / v) * 100}%` }} />
                </span>
              </button>
            );
          })}
      </div>
      <div className="mt-3 flex items-center gap-4 text-[11px] text-gray-400 dark:text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-green-200 dark:bg-green-500/40" /> Views
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-green-600/70 dark:bg-green-400/70" /> Apply clicks
        </span>
      </div>
    </div>
  );
}

// ---- How candidates apply ------------------------------------------------------------------------------

type ApplyMode = "reblet" | "link";

export function ApplyDemo() {
  const [ref, visible] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<ApplyMode>("reblet");
  const [phase, setPhase] = useState(0); // 0 idle, 1 pressing Apply, 2 opened, 3 working, 4 done
  const picked = useRef(false);
  const shown = reduced ? 4 : phase;

  // Phase 5 is a beat to read the result; then it starts over, switching modes until the visitor picks one.
  useTicker(visible && !reduced, 1300, () => {
    if (phase < 5) return setPhase(phase + 1);
    if (!picked.current) setMode(mode === "reblet" ? "link" : "reblet");
    setPhase(0);
  });

  function choose(m: ApplyMode) {
    picked.current = true;
    setMode(m);
    setPhase(1);
  }

  return (
    <div ref={ref}>
      <div role="radiogroup" aria-label="Where candidates apply" className="mb-4 flex rounded-full border border-gray-200 p-0.5 dark:border-white/15">
        {(
          [
            ["reblet", "On Reblet"],
            ["link", "Your own link"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mode === m}
            onClick={() => choose(m)}
            className={`h-8 flex-1 cursor-pointer rounded-full px-3 text-xs font-semibold transition-colors sm:text-sm ${
              mode === m ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* The role as a student sees it */}
      <div className="relative flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-white/10">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-sm font-bold text-white dark:bg-white dark:text-gray-900">A</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">Embedded Software Intern</p>
          <p className="truncate text-xs text-gray-500 dark:text-zinc-400">Acme Robotics · Toronto, ON · $32/hr</p>
        </div>
        <span
          className={`relative inline-flex h-8 shrink-0 items-center rounded-full border-2 border-black bg-green-400 px-3.5 text-xs font-semibold text-black transition-all duration-150 ${
            shown === 1 ? "translate-y-[2px] shadow-none" : "shadow-[0_2px_0_0_#000]"
          }`}
        >
          Apply
          {/* The pointer that clicks it */}
          {!reduced && (
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 drop-shadow transition-all duration-700 ease-out"
              style={{ opacity: shown <= 1 ? 1 : 0, transform: shown === 0 ? "translate(26px, 30px)" : "translate(2px, 2px)" }}
            >
              <path d="M5 3l14 8-6 1.5L10 19z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </div>

      {/* What happens next */}
      <div className="mt-3 min-h-[9.5rem]">
        {shown < 2 && (
          <div className="flex h-[9.5rem] items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 text-center text-xs text-gray-400 dark:border-white/10 dark:text-zinc-500">
            {mode === "reblet" ? "They apply right here, with a resume and a note." : "The button opens your careers page."}
          </div>
        )}
        {shown >= 2 &&
          (mode === "reblet" ? (
            <div key="reblet" className="animate-pop-in rounded-xl border border-gray-200 p-3 dark:border-white/10">
              <p className="text-xs font-semibold text-gray-900 dark:text-zinc-100">Apply to Acme Robotics</p>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <span className="truncate rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 dark:border-white/10 dark:text-zinc-300">Maya Chen</span>
                <span className="truncate rounded-lg border border-gray-200 px-2.5 py-1.5 text-gray-700 dark:border-white/10 dark:text-zinc-300">maya@school.edu</span>
              </div>
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs dark:border-white/10">
                <span className="text-gray-700 dark:text-zinc-300">resume.pdf</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                  {shown >= 3 && <span className="animate-fill-x block h-full w-full rounded-full bg-green-500" />}
                </span>
              </div>
              {shown >= 4 && (
                <p className="animate-pop-in mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-green-700 dark:text-green-400">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  Sent. Maya is now in your dashboard under New.
                </p>
              )}
            </div>
          ) : (
            <div key="link" className="animate-pop-in overflow-hidden rounded-xl border border-gray-200 dark:border-white/10">
              <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="flex gap-1">
                  <span className="h-2 w-2 rounded-full bg-gray-300 dark:bg-white/20" />
                  <span className="h-2 w-2 rounded-full bg-gray-300 dark:bg-white/20" />
                  <span className="h-2 w-2 rounded-full bg-gray-300 dark:bg-white/20" />
                </span>
                <span className="min-w-0 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-gray-500 dark:bg-[#0f1113] dark:text-zinc-400">careers.acme.dev/jobs/embedded-intern</span>
              </div>
              <div className="flex flex-col gap-2 p-3">
                {shown >= 3 ? (
                  <>
                    <span className="animate-pop-in h-2.5 w-2/3 rounded-full bg-gray-200 dark:bg-white/15" />
                    <span className="animate-pop-in h-2 w-full rounded-full bg-gray-100 dark:bg-white/10" style={{ animationDelay: "80ms" }} />
                    <span className="animate-pop-in h-2 w-5/6 rounded-full bg-gray-100 dark:bg-white/10" style={{ animationDelay: "160ms" }} />
                  </>
                ) : (
                  <span className="h-2 w-1/3 animate-pulse rounded-full bg-gray-100 dark:bg-white/10" />
                )}
                {shown >= 4 && <p className="animate-pop-in pt-1 text-xs font-semibold text-gray-700 dark:text-zinc-300">Candidates land on your own careers page or ATS.</p>}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
