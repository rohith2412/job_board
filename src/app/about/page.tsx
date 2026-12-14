import type { Metadata } from "next";
import Link from "next/link";
import { getCompanySummaries } from "@/lib/data";

export const metadata: Metadata = {
  title: "About Reblet | SWE Jobs Board for Interns & New Grads",
  description: "Reblet posts curated software engineering internships and new grad jobs daily. No spam, no duplicates, salary info included. Built for CS students and early-career engineers.",
  openGraph: {
    title: "About Reblet | SWE Jobs for Interns & New Grads",
    description: "Curated SWE jobs posted daily. No spam, no duplicates, salary info included.",
    type: "website",
    url: "https://www.reblet.com/about",
    siteName: "Reblet",
  },
  alternates: {
    canonical: "https://www.reblet.com/about",
  },
};

export default async function AboutPage() {
  const summaries = await getCompanySummaries();
  const companies = summaries.map((c) => c.company);
  const jobCount = summaries.reduce((n, c) => n + c.count, 0);

  return (
    <main className="min-h-screen bg-white dark:bg-[#09090b]">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <Link
          href="/"
          className="text-sm font-medium text-gray-400 hover:text-gray-600 transition-colors dark:text-zinc-500 dark:hover:text-zinc-300"
        >
          &larr; Back to home
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mt-8 mb-6 dark:text-zinc-100">About Reblet</h1>

        <div className="flex flex-col gap-8 text-base text-gray-600 leading-relaxed dark:text-zinc-400">
          <p className="text-lg">
            Reblet is a curated job board built specifically for software engineers looking for opportunities in the United States and Canada.
          </p>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">Our Mission</h2>
            <p>
              Job searching shouldn&apos;t feel like scrolling through an endless feed of irrelevant listings. We built Reblet to cut through the noise - every job on our platform is handpicked and verified, so you spend less time searching and more time applying to roles that actually matter.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">What Makes Us Different</h2>
            <ul className="flex flex-col gap-4">
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Curated listings</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Every job is reviewed before it goes live. No spam, no duplicates, no ghost listings.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Software engineering focus</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">We only list software engineering roles - from internships to senior positions. No unrelated jobs cluttering your search.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Apply directly</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Apply to company-posted jobs right on Reblet with your resume. No redirects, no account walls.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Updated daily</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">New jobs are added every day so you never miss an opportunity.</p>
                </div>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">By the Numbers</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-xl p-5 text-center dark:bg-white/[0.03]">
                <p className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{jobCount}+</p>
                <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Active jobs</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-5 text-center dark:bg-white/[0.03]">
                <p className="text-2xl font-bold text-gray-900 dark:text-zinc-100">{companies.length}+</p>
                <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Companies hiring</p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">For Employers</h2>
            <p className="mb-4">
              Looking to hire software engineers? Post your jobs on Reblet and reach a focused audience of qualified candidates. Company-posted jobs get premium placement with your logo, description, and a direct apply button.
            </p>
            <Link
              href="/employers"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-black border-2 border-black bg-green-300 shadow-[0_3px_0_0_#000] hover:shadow-[0_1px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[3px] transition-all"
            >
              Post a Job
            </Link>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">Contact</h2>
            <p>
              Have a question, suggestion, or partnership inquiry? Reach out to us at{" "}
              <a href="mailto:rayandteamsupport@gmail.com" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
                rayandteamsupport@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
