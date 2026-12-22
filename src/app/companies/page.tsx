import type { Metadata } from "next";
import CompanyRows, { CompanyLetters } from "@/components/CompanyRows";
import { getCompanySummaries } from "@/lib/data";
import { biggest, companyRows, lettersWith } from "@/lib/company-list";

const title = "Companies Hiring Right Now, Worldwide";
const description = "Every company with open jobs on Reblet, how many roles each has and where they are. Read from their own career pages, with pay where it's listed.";

export const metadata: Metadata = {
  title: `${title} | Reblet`,
  description,
  openGraph: { title, description, type: "website", url: "https://www.reblet.com/companies", siteName: "Reblet" },
  alternates: { canonical: "https://www.reblet.com/companies" },
};

export default async function CompaniesPage() {
  const rows = companyRows(await getCompanySummaries());

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <div className="mx-auto max-w-3xl flex flex-col min-h-screen">
        <div className="px-6 py-8 border-b border-gray-100 dark:border-white/10">
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight dark:text-zinc-100">
            Companies hiring now
          </h1>
          <p className="mb-5 text-sm text-gray-500 mt-1 dark:text-zinc-400">
            {rows.length.toLocaleString("en-US")} companies have open jobs right now
          </p>
          <CompanyLetters letters={lettersWith(rows)} />
        </div>

        <div className="flex-1 px-6 py-6">
          <h2 className="mb-4 text-base font-bold text-gray-900 dark:text-zinc-100">Most open jobs</h2>
          <CompanyRows rows={biggest(rows, 100)} />
        </div>
      </div>
    </main>
  );
}
