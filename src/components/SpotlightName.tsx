"use client";

import { useState, type CSSProperties } from "react";
import { BLEND, DRAW } from "@/components/LogoSquare";
import { useSpotlight, type Spotlight } from "@/lib/spotlight";

// The company's color, kept light enough to read on black and dark enough to read on white.
const INK = "[color:oklch(from_var(--spot)_min(l,0.6)_c_h)] dark:[color:oklch(from_var(--spot)_max(l,0.74)_c_h)]";

// A company, or the plain words the headline starts with.
type Said = Spotlight | { name: string; color: ""; logo?: undefined };

function Word({ word, move, after = 0 }: { word: Said; move: string; after?: number }) {
  return (
    <span className={`col-start-1 row-start-1 ${word.color ? INK : ""}`} style={word.color ? ({ "--spot": `rgb(${word.color})` } as CSSProperties) : undefined}>
      {word.logo && (
        // Its tile from the square.
        <span
          className={`mr-[0.18em] inline-grid h-[0.8em] w-[0.8em] place-items-center bg-white align-[0.075em] ring-1 ring-gray-900/15 dark:bg-black dark:ring-white/25 ${move}`}
          style={{ animationDelay: `${after}ms` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts */}
          <img src={word.logo} alt="" width={96} height={96} className={`h-[76%] w-[76%] ${BLEND} ${DRAW[word.draw]}`} />
        </span>
      )}
      {[...word.name].map((letter, i) => (
        <span key={i} className={`inline-block whitespace-pre ${move}`} style={{ animationDelay: `${after + (i + 1) * 24}ms` }}>
          {letter}
        </span>
      ))}
    </span>
  );
}

// The end of the landing page's headline: "the source", then the companies of the logo square one after another, each
// rolling in letter by letter in its own color once the last has cleared. For the eye only; screen readers get the plain headline.
export default function SpotlightName({ first }: { first: string }) {
  const spot = useSpotlight();
  const [words, setWords] = useState<{ now: Said; before: Said | null }>({ now: { name: first, color: "" }, before: null });
  const [turn, setTurn] = useState(0);
  if ((spot?.name ?? first) !== words.now.name) {
    setWords({ now: spot ?? { name: first, color: "" }, before: words.now });
    setTurn(turn + 1);
  }
  return (
    <span className="-mb-[0.25em] inline-grid overflow-clip pb-[0.25em] pl-[2px] pr-[0.08em]">
      {words.before && <Word key={`out-${turn}`} word={words.before} move="letter-out" />}
      <Word key={`in-${turn}`} word={words.now} move={turn > 0 ? "letter-in" : ""} after={turn > 0 ? 240 : 0} />
    </span>
  );
}
