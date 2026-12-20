import Link from "next/link";
import LinkGrid, { type GridLink } from "@/components/LinkGrid";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/job-seo";

// A page of links to the list pages, so people and search engines can reach all of them.
export default function ListHub({ path, title, intro, groups }: { path: string; title: string; intro: string; groups: { title: string; links: GridLink[] }[] }) {
  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([["Jobs", "/jobs"], [title, path]])) }} />
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:max-w-6xl">
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-gray-500 dark:text-zinc-400">
          <Link href="/jobs" prefetch={false} className="hover:text-gray-900 hover:underline dark:hover:text-zinc-100">Jobs</Link>
        </nav>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">{title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-600 sm:text-base dark:text-zinc-400">{intro}</p>
        <div className="mt-8 flex flex-col gap-10">
          {groups.map((g) => <LinkGrid key={g.title} {...g} />)}
        </div>
      </div>
    </main>
  );
}
