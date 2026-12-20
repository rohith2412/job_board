import Link from "next/link";

export type GridLink = { href: string; label: string; count?: number };

// Links to other list pages, each with how many jobs it has.
export default function LinkGrid({ title, links, more }: { title: string; links: GridLink[]; more?: GridLink }) {
  if (!links.length) return null;
  return (
    <section>
      <h2 className="text-base font-bold text-gray-900 dark:text-zinc-100">{title}</h2>
      <ul className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.href} className="border-b border-gray-200 dark:border-white/10">
            {/* Not prefetched: loading every list ahead of a click would make the server build each of them. */}
            <Link href={l.href} prefetch={false} className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-medium text-gray-800 underline-offset-4 hover:underline dark:text-zinc-200">
              <span className="min-w-0 truncate">{l.label}</span>
              {l.count !== undefined && <span className="shrink-0 font-normal tabular-nums text-gray-500 dark:text-zinc-500">{l.count.toLocaleString("en-US")}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {more && (
        <Link href={more.href} prefetch={false} className="mt-4 inline-block text-sm font-semibold text-gray-900 underline underline-offset-4 hover:text-gray-600 dark:text-zinc-100 dark:hover:text-zinc-300">
          {more.label}
        </Link>
      )}
    </section>
  );
}
