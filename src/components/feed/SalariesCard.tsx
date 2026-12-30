import Link from "next/link";

const ROLES = [
  ["software-engineer", "Software Engineer"],
  ["product-manager", "Product Manager"],
  ["data-scientist", "Data Scientist"],
  ["software-engineering-internships", "Internships"],
] as const;

// The Salaries pages, featured at the top of the feed.
export default function SalariesCard() {
  return (
    <section aria-label="Salaries" className="border-b border-gray-100 px-4 py-5 dark:border-zinc-800">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-semibold">What does your role pay?</h2>
          <p className="text-sm text-gray-500 dark:text-zinc-400">See pay by role, level and company, from open jobs.</p>
        </div>
        <Link href="/salaries" prefetch={false} className="shrink-0 bg-gray-900 px-5 py-2 text-sm font-bold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
          See pay
        </Link>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {ROLES.map(([slug, name]) => (
          <li key={slug}>
            <Link href={`/salaries/${slug}`} prefetch={false} className="inline-flex h-9 items-center bg-gray-100 px-3 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-white/10 dark:text-zinc-300 dark:hover:bg-white/15">{name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
