import type { ReactNode } from "react";
import { display } from "@/lib/landing-style";

// The part of a job application each plan takes off your hands, drawn with real companies' logos. Everything but the
// logos is plain bars, so there is nothing to dig out of the page's code.
const ROW = "flex h-[52px] items-center gap-3.5 border-b border-gray-900/10 px-5 last:border-b-0 max-lg:nth-2:border-b-0 lg:px-7 dark:border-white/15";
const Logo = ({ src }: { src?: string }) => (
  <span className="grid h-9 w-9 shrink-0 place-items-center bg-white ring-1 ring-gray-900/10">
    {/* eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts */}
    {src && <img src={src} alt="" width={36} height={36} className="h-7 w-7 object-contain" />}
  </span>
);

export const EmailsPicture = ({ logos }: { logos: string[] }) => [0, 1, 2].map((i) => (
  <div key={i} className={ROW}>
    <Logo src={logos[i]} />
    <span className="flex items-center text-lg text-gray-900 dark:text-white">
      {["careers", "jobs", "hiring"][i]}@<span className="ml-1 h-3.5 bg-gray-900/25 blur-[3px] dark:bg-white/40" style={{ width: [92, 116, 74][i] }} />
    </span>
  </div>
));

export const ApplyPicture = ({ logos }: { logos: string[] }) => [3, 4, 5].map((at, i) => (
  <div key={at} className={`${ROW} ${i === 1 ? "max-lg:hidden" : ""}`}>
    <Logo src={logos[at]} />
    {i < 2 ? (
      <span className="flex flex-1 items-center justify-between text-lg text-gray-900 dark:text-white">
        Application sent
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5dd79a" strokeWidth="3"><path d="m4 12.5 5.5 5.5L20 7" /></svg>
      </span>
    ) : (
      <span className="flex-1 text-lg leading-tight text-gray-900 dark:text-white">
        Filling in the form
        <span className="mt-1.5 block h-1 bg-gray-900/10 dark:bg-white/15"><span className="block h-full w-3/5 bg-[#5dd79a]" /></span>
      </span>
    )}
  </div>
));

export const AllPicture = ({ logos }: { logos: string[] }) => (
  <div className="grid h-full grid-cols-6 grid-rows-2 lg:grid-rows-3 gap-px bg-black/20">
    {Array.from({ length: 18 }, (_, i) => (
      <span key={i} className={`grid place-items-center ${i > 11 ? "max-lg:hidden" : ""} ${logos[i] ? "bg-white" : "bg-[#5dd79a]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- logos come from many hosts */}
        {logos[i] && <img src={logos[i]} alt="" width={32} height={32} className="h-8 w-8 object-contain" />}
      </span>
    ))}
  </div>
);

// One column of /pricing: a picture, what it is, its price and button (`children`), and what's in it.
export default function PriceBox({ id, title, line, items, picture, green, children }: { id: string; title: string; line: string; items: string[]; picture: ReactNode; green?: boolean; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`flex flex-col ${green ? "bg-[#5dd79a] text-black" : "bg-white text-gray-900 dark:bg-black dark:text-white"}`}
    >
      <div aria-hidden="true" className={`h-[105px] overflow-hidden lg:h-[157px] border-b ${green ? "border-black/20" : "border-gray-900/15 dark:border-white/20"}`}>{picture}</div>
      <div className="flex flex-1 flex-col px-5 pb-7 pt-3 lg:px-7 lg:pt-5">
        <h2 id={`${id}-title`} className={`${display.className} text-[28px] font-semibold leading-none tracking-[-0.04em]`}>{title}</h2>
        <p className="mt-2 text-pretty text-base leading-snug opacity-80">{line}</p>
        {children}
        <ul className="mt-6 text-base leading-snug">
          {items.map((p) => <li key={p} className="border-t border-current/15 py-2.5">{p}</li>)}
        </ul>
      </div>
    </section>
  );
}
