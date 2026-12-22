import Link from "next/link";
import { letterPath, type CompanyRow } from "@/lib/company-list";

// The look of every row is set once, here on the list: hundreds of rows each carrying their own classes make a heavy page.
const LIST =
  "flex flex-col gap-3 [&>a]:grid [&>a]:grid-cols-[1fr_auto_auto] [&>a]:items-center [&>a]:gap-x-2 [&>a]:rounded-xl [&>a]:border [&>a]:border-gray-100 [&>a]:p-5 [&>a]:transition-all hover:[&>a]:border-gray-200 hover:[&>a]:shadow-sm dark:[&>a]:border-white/10 " +
  "[&_b]:min-w-0 [&_b]:text-base [&_b]:font-semibold [&_b]:text-gray-900 dark:[&_b]:text-zinc-100 " +
  "[&_small]:col-start-1 [&_small]:mt-0.5 [&_small]:text-sm [&_small]:text-gray-500 dark:[&_small]:text-zinc-400 " +
  "[&_i]:col-start-2 [&_i]:row-span-2 [&_i]:row-start-1 [&_i]:text-sm [&_i]:font-medium [&_i]:not-italic [&_i]:text-gray-500 dark:[&_i]:text-zinc-400 " +
  "[&>a]:after:col-start-3 [&>a]:after:row-span-2 [&>a]:after:row-start-1 [&>a]:after:size-2 [&>a]:after:-rotate-45 [&>a]:after:border-b-2 [&>a]:after:border-r-2 [&>a]:after:border-gray-400 [&>a]:after:content-['']";

export default function CompanyRows({ rows }: { rows: CompanyRow[] }) {
  return (
    <div className={LIST}>
      {rows.map((c) => (
        <Link key={c.slug} href={`/companies/${c.slug}`} prefetch={false}>
          <b>{c.name}</b>
          {c.locations.length > 0 && <small>{c.locations.join(" · ")}</small>}
          <i>{`${c.count.toLocaleString("en-US")} ${c.count === 1 ? "role" : "roles"}`}</i>
        </Link>
      ))}
    </div>
  );
}

export function CompanyLetters({ letters, current }: { letters: string[]; current?: string }) {
  return (
    <nav aria-label="Companies by letter" className="flex flex-wrap gap-1.5">
      {letters.map((l) => (
        <Link
          key={l}
          href={letterPath(l)}
          prefetch={false}
          aria-current={l === current ? "page" : undefined}
          className="flex h-10 min-w-10 items-center justify-center rounded-lg border border-gray-200 px-2 text-sm font-semibold uppercase text-gray-700 hover:border-gray-400 aria-[current=page]:border-gray-900 aria-[current=page]:bg-gray-900 aria-[current=page]:text-white dark:border-white/10 dark:text-zinc-300 dark:hover:border-white/30 dark:aria-[current=page]:border-white dark:aria-[current=page]:bg-white dark:aria-[current=page]:text-black"
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
