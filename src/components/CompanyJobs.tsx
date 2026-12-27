"use client";

import Link from "next/link";

// Ready to show, or "" to leave out: formatted on the server, so it reads the same in every browser.
export type CompanyJobRow = { slug: string; title: string; location: string; pay: string; type: string; posted: string };

// A company's jobs, in the look of the rows on /jobs. A client component handed only each job's text: the page is stored
// with a second copy of whatever it is handed, which would otherwise repeat every class name on every row.
export default function CompanyJobs({ jobs }: { jobs: CompanyJobRow[] }) {
  return (
    <ul>
      {jobs.map((job) => (
        <li key={job.slug} className="group relative transition-colors hover:bg-gray-50 sm:-mx-4 sm:px-4 dark:hover:bg-white/[0.03]">
          <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-green-400 transition-transform duration-200 group-hover:scale-y-100 motion-reduce:transition-none" />
          <div className="border-b border-gray-200 py-4 sm:flex sm:items-center sm:gap-4 dark:border-white/10">
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold leading-snug text-gray-900 sm:text-[17px] dark:text-zinc-100">
                <Link href={`/jobs/${job.slug}`} prefetch={false} className="break-words underline-offset-4 outline-none after:absolute after:inset-0 group-hover:underline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-gray-900 dark:focus-visible:after:outline-white">
                  {job.title}
                </Link>
              </h3>
              <p className="mt-1 line-clamp-2 text-sm leading-snug text-gray-600 dark:text-zinc-400">{[job.location, job.type].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3 text-sm sm:mt-0 sm:block sm:w-44 sm:shrink-0 sm:text-right">
              {job.pay && <p className="font-semibold leading-snug text-gray-900 dark:text-zinc-100">{job.pay}</p>}
              {job.posted && <p className="text-gray-500 dark:text-zinc-500">{job.posted}</p>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
