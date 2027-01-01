import type { ReactNode } from "react";
import { FRAME, display } from "@/lib/landing-style";

export const Checks = ({ items }: { items: string[] }) => (
  <ul className="mt-5 space-y-2 border-t border-gray-900/15 pt-5 text-left text-base leading-snug text-gray-900 dark:border-white/20 dark:text-white">
    {items.map((p) => (
      <li key={p} className="flex gap-3">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="mt-0.5 shrink-0">
          <path d="m4 12.5 5.5 5.5L20 7" />
        </svg>
        {p}
      </li>
    ))}
  </ul>
);

// One of the boxes side by side on /pricing: what it is, its price and button, and what's in it.
export default function PriceBox({ id, title, line, items, note, strong, children }: { id: string; title: string; line: string; items: string[]; note?: string; strong?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`flex w-full max-w-[520px] flex-col bg-white px-4 py-7 text-center sm:px-7 dark:bg-black ${strong ? "ring-2 ring-gray-900 dark:ring-white" : FRAME}`}>
      <h2 id={`${id}-title`} className={`${display.className} text-[30px] font-semibold leading-[1.05] tracking-[-0.045em] text-gray-900 dark:text-white`}>{title}</h2>
      <p className="mt-3 text-pretty text-base leading-snug text-gray-600 lg:min-h-11 dark:text-zinc-300">{line}</p>
      {children}
      <Checks items={items} />
      {note && <p className="mt-4 text-left text-sm leading-snug text-gray-600 dark:text-zinc-400">{note}</p>}
    </section>
  );
}
