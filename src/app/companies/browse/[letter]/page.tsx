import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CompanyRows, { CompanyLetters } from "@/components/CompanyRows";
import { getCompanySummaries } from "@/lib/data";
import { companyRows, letterOf, letterPath, LETTERS, lettersWith, OTHER } from "@/lib/company-list";
import { breadcrumbJsonLd, jsonLdString } from "@/lib/job-seo";

type Props = { params: Promise<{ letter: string }> };

export const generateStaticParams = () => LETTERS.map((letter) => ({ letter }));

const heading = (letter: string) => (letter === OTHER ? "Companies hiring now: 0-9" : `Companies hiring now: ${letter.toUpperCase()}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { letter } = await params;
  if (!LETTERS.includes(letter)) return { title: "Not found | Reblet", robots: { index: false } };
  const count = companyRows(await getCompanySummaries()).filter((r) => letterOf(r.slug) === letter).length;
  const starts = letter === OTHER ? "a number" : letter.toUpperCase();
  const title = `Companies Hiring Now, ${letter === OTHER ? OTHER : starts}`;
  const description = `${count.toLocaleString("en-US")} companies starting with ${starts} have open jobs right now. See how many roles each has and where, then apply on their own site.`;
  const url = `https://www.reblet.com${letterPath(letter)}`;
  return {
    title: `${title} | Reblet`,
    description,
    openGraph: { title, description, type: "website", url, siteName: "Reblet" },
    alternates: { canonical: url },
    ...(count === 0 && { robots: { index: false, follow: true } }),
  };
}

export default async function CompaniesByLetterPage({ params }: Props) {
  const { letter } = await params;
  if (!LETTERS.includes(letter)) notFound();
  const all = companyRows(await getCompanySummaries());
  const rows = all.filter((r) => letterOf(r.slug) === letter);

  return (
    <main className="min-h-screen bg-white dark:bg-[#121214]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([["Companies", "/companies"], [heading(letter), letterPath(letter)]])) }} />
      <div className="mx-auto max-w-3xl flex flex-col min-h-screen">
        <div className="px-6 py-8 border-b border-gray-100 dark:border-white/10">
          <Link href="/companies" prefetch={false} className="text-sm text-gray-500 hover:text-gray-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">All companies</Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900 tracking-tight dark:text-zinc-100">{heading(letter)}</h1>
          <p className="mb-5 text-sm text-gray-500 mt-1 dark:text-zinc-400">
            {rows.length.toLocaleString("en-US")} {rows.length === 1 ? "company has" : "companies have"} open jobs right now
          </p>
          <CompanyLetters letters={lettersWith(all)} current={letter} />
        </div>
        <div className="flex-1 px-6 py-6">
          <CompanyRows rows={rows} />
        </div>
      </div>
    </main>
  );
}
