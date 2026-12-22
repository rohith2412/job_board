"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { setSpotlight, useSpotlight, type Spotlight } from "@/lib/spotlight";
import { slugifyCompany } from "@/lib/utils";

export type SquareLogo = Spotlight;

const TILES = 25;
const EVERY_MS = 850;
// How long the headline stays on one company, and the longest name that fits it on a phone.
const SPOTLIGHT_MS = 2_300;
const LONGEST_NAME = 9;
const GREY = "160 160 170";
// The order tiles change in: scattered, so the eye isn't led along a row.
const ORDER = Array.from({ length: TILES }, (_, tile) => (tile * 7) % TILES);
// How each kind of logo is drawn (logo-look.ts). It is blended in, so the paper around a logo drops out: the white on white, the black on black.
export const BLEND = "rounded-[22%] object-contain mix-blend-multiply dark:mix-blend-screen";
const LOGO = `col-start-1 row-start-1 h-[54%] w-[54%] ${BLEND}`;
export const DRAW = { flip: "dark:[filter:invert(1)_hue-rotate(180deg)_brightness(1.4)]", pale: "[filter:invert(1)_hue-rotate(180deg)] dark:[filter:none]", asis: "", card: "bg-white p-[6%]" };

// A square of company logos, 5 by 5 with no gaps, each opening that company's jobs. One tile at a time turns over to another
// company, and every few turns the headline names the one that just arrived (spotlight.ts).
// After `step` changes the square shows logos number `step` to `step + 24`, so no company is ever in it twice.
export default function LogoSquare({ logos, className = "", style }: { logos: SquareLogo[]; className?: string; style?: CSSProperties }) {
  const [step, setStep] = useState(0);
  const square = useRef<HTMLUListElement>(null);
  // Held still while someone points at it or tabs through it, so a tile never changes under their click.
  const [held, setHeld] = useState(false);
  const enough = logos.length > TILES;
  const spot = useSpotlight();
  const spotAt = useRef(0);

  useEffect(() => () => setSpotlight(null), []);

  useEffect(() => {
    const el = square.current;
    if (!el || !enough || held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let inView = false;
    let stopped = false;
    const watcher = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    watcher.observe(el);
    // The next logo is loaded before its turn, so a tile never rolls over to an empty square.
    const next = new Image();
    next.src = logos[(step + TILES) % logos.length].logo;
    const timer = setInterval(() => {
      if (!inView || document.hidden || !next.complete || stopped) return;
      stopped = true;
      setStep(step + 1);
      const arrived = logos[(step + TILES) % logos.length];
      if (arrived.name.length > LONGEST_NAME || performance.now() - spotAt.current < SPOTLIGHT_MS) return;
      spotAt.current = performance.now();
      setSpotlight(arrived);
    }, EVERY_MS);
    return () => {
      clearInterval(timer);
      watcher.disconnect();
    };
  }, [step, held, enough, logos]);

  if (logos.length < TILES) return null;
  return (
    <ul
      ref={square}
      aria-label="Companies with open jobs"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={`grid aspect-square w-full grid-cols-5 overflow-hidden bg-white ring-1 ring-gray-900/15 dark:bg-black dark:ring-white/20 ${className}`}
      style={style}
    >
      {ORDER.map((place, tile) => {
        // How many times this tile has changed, and so which logo it's on.
        const turns = Math.floor((step + TILES - 1 - place) / TILES);
        const now = logos[(turns * TILES + place) % logos.length];
        const before = turns > 0 ? logos[((turns - 1) * TILES + place) % logos.length] : null;
        return (
          <li
            key={tile}
            onPointerEnter={(e) => e.pointerType === "mouse" && now.name.length <= LONGEST_NAME && setSpotlight(now)}
            className="relative isolate bg-white shadow-[inset_-1px_-1px_0_rgba(17,24,39,0.09)] dark:bg-black dark:shadow-[inset_-1px_-1px_0_rgba(255,255,255,0.09)]"
          >
            <Link
              href={`/companies/${slugifyCompany(now.name)}`}
              prefetch={false}
              title={now.name}
              className="group grid h-full w-full place-items-center overflow-hidden outline-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-gray-900 dark:focus-visible:outline-white"
            >
              <span
                key={`glow-${turns}`}
                aria-hidden
                className={`col-start-1 row-start-1 h-full w-full opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${before ? "logo-glow-on" : ""}`}
                style={{ background: `radial-gradient(circle, rgb(${now.color || GREY} / 0.2), rgb(${now.color || GREY} / 0.04) 55%, transparent 75%)` }}
              />
              {before && (
                // eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts
                <img key={`out-${turns}`} src={before.logo} alt="" width={96} height={96} className={`${LOGO} ${DRAW[before.draw]} logo-out`} />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts */}
              <img key={`in-${turns}`} src={now.logo} alt={now.name} width={96} height={96} className={`${LOGO} ${DRAW[now.draw]} ${before ? "logo-in" : "logo-wave"}`} style={before ? undefined : { animationDelay: `${150 + ((tile % 5) + Math.floor(tile / 5)) * 70}ms` }} />
              <span
                aria-hidden
                className={`col-start-1 row-start-1 h-full w-full transition-opacity duration-500 ${spot?.name === now.name ? "opacity-100" : "opacity-0"}`}
                style={{ boxShadow: `inset 0 0 0 2px rgb(${now.color || GREY})` }}
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
