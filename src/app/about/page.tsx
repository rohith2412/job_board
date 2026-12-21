import type { Metadata } from "next";
import Link from "next/link";
import { getCompanySummaries } from "@/lib/data";

export const metadata: Metadata = {
  title: "About Reblet | Jobs & Internships Worldwide, From Company Career Pages",
  description: "Reblet lists jobs, internships and new grad roles in every country, read from company career pages every day, with pay where it's listed.",
  openGraph: {
    title: "About Reblet | Jobs & Internships Worldwide, From Company Career Pages",
    description: "Jobs, internships and new grad roles read from company career pages every day.",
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
    <main className="min-h-screen bg-white dark:bg-[#121214]">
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
            Reblet is a job board for every country. It started with software internships and new grad roles, and now lists every kind of job from the companies it follows.
          </p>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">Our Mission</h2>
            <p>
              Job searching shouldn&apos;t feel like scrolling through an endless feed of irrelevant listings. We built Reblet to cut through the noise - jobs come from companies' own career pages, so you spend less time searching and more time applying to roles that are really open.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">What Makes Us Different</h2>
            <ul className="flex flex-col gap-4">
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Straight from the source</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Jobs are read from companies' own career pages and taken down when the company closes them, with repeats of the same role left out.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Every kind of role</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Software, data, hardware, product, sales, operations and more, from internships to senior positions, with filters to keep only what you want.</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="text-green-500 font-bold text-lg mt-0.5">✓</span>
                <div>
                  <strong className="text-gray-800 dark:text-zinc-200">Apply directly</strong>
                  <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">Apply on the company's own site, or right on Reblet for jobs companies post here.</p>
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
              Looking to hire? Post your jobs on Reblet and reach students, new grads and experienced professionals. Company-posted jobs get premium placement with your logo, description, and a direct apply button.
            </p>
            <Link
              href="/employers"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-black border-2 border-black bg-green-300 shadow-[0_3px_0_0_#000] hover:shadow-[0_1px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[3px] transition-all"
            >
              Post a Job
            </Link>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-3 dark:text-zinc-200">Where we find companies</h2>
            <p>
              We find company job boards in public job lists on GitHub, in the links of jobs already on Reblet, and in{" "}
              <a href="https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/ats-directory" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
                LastRound AI&apos;s directory of company job boards
              </a>{" "}
              (CC BY 4.0), from their{" "}
              <a href="https://lastroundai.com/blog/salary-transparency-study-2026" className="text-gray-800 underline hover:text-gray-600 dark:text-zinc-200 dark:hover:text-zinc-300">
                pay transparency study
              </a>
              .
            </p>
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
