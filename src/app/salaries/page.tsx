import type { Metadata } from "next";
import SalariesView from "@/components/SalariesView";
import SalarySearch from "@/components/SalarySearch";
import { jsonLdString } from "@/lib/job-seo";
import { getSalaries } from "@/lib/salaries";
import { lockedPayJsonLd } from "@/lib/salary-text";

const URL = "https://www.reblet.com/salaries";
const TITLE = "Salaries: What Companies Pay by Role, Level & Company";
const DESCRIPTION = "What open jobs pay right now, from internships to managers. See pay by role, the companies that pay most and the highest-paying open jobs, all taken from job posts.";

export const metadata: Metadata = {
  title: `${TITLE} | Reblet`,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: URL, siteName: "Reblet" },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
  alternates: { canonical: URL },
};

export default async function SalariesPage() {
  const { salaries, logos } = await getSalaries();
  const asOf = new Date(salaries.asOf).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Toronto" });
  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(lockedPayJsonLd({ name: TITLE, path: "/salaries", updated: salaries.asOf })) }} />
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:px-6 lg:max-w-6xl">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-zinc-100">Salaries</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-500 dark:text-zinc-400">
          What {salaries.jobs.toLocaleString("en-US")} open jobs at {salaries.companies.toLocaleString("en-US")} companies say they pay. Taken from the job posts, not reported by employees. Updated {asOf}.
        </p>
        <SalarySearch find={salaries.find}>
          <SalariesView groups={salaries.groups} logos={logos} />
        </SalarySearch>
      </div>
    </main>
  );
}
