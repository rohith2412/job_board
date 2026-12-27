import Link from "next/link";
import LinkGrid from "@/components/LinkGrid";
import { ROLE_BY_SLUG, roleJobs } from "@/lib/job-lists";
import { rolePath } from "@/lib/list-links";

const ROLES = ["software-engineer", "sales", "marketing", "operations", "product-manager", "account-executive"].flatMap((slug) => ROLE_BY_SLUG.get(slug) ?? []);

// Shown, as a real 404, for a job the company has taken down. Nearly everyone who lands here followed a link or a search
// result to a job that was open, so it says what happened and where to look next. Nothing here may come from the database:
// this is stored as part of every job page, so live counts would have each of them saved again every hour.
export default function JobClosed() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:max-w-6xl">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">This job is no longer open</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-600 sm:text-base dark:text-zinc-400">The company has taken it down, or the link is wrong. There are plenty more to look through.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/jobs" prefetch={false} className="flex h-11 items-center bg-gray-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-gray-700 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
            See open jobs
          </Link>
          <Link href="/companies" prefetch={false} className="flex h-11 items-center border border-gray-900 px-5 text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-900 hover:text-white dark:border-white/40 dark:text-zinc-100 dark:hover:bg-white dark:hover:text-black">
            Browse companies
          </Link>
        </div>
        <div className="mt-12">
          <LinkGrid title="Browse by role" links={ROLES.map((r) => ({ href: rolePath(r.slug), label: roleJobs(r) }))} more={{ href: "/jobs/roles", label: "All roles" }} />
        </div>
      </div>
    </main>
  );
}
