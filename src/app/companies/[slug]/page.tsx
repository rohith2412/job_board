import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompanyJobs, getCompanySummaries } from "@/lib/data";
import { cleanSnippet, formatSalary, slugifyCompany } from "@/lib/utils";
import { breadcrumbJsonLd, companySeo, jsonLdString } from "@/lib/job-seo";
import { listIntro, payRange, ROLE_BY_SLUG, roleJobs, rolesOf } from "@/lib/job-lists";
import LinkGrid from "@/components/LinkGrid";

// Only the 100 companies with the most jobs are built with each deploy; the rest on their first visit, then cached.
// (Building all 1,400+ every deploy cost build time and a fresh save of every page.)
export async function generateStaticParams() {
  const companies = await getCompanySummaries();
  return [...companies]
    .sort((a, b) => b.count - a.count)
    .slice(0, 100)
    .map((c) => ({ slug: slugifyCompany(c.company) }));
}

// The company whose page this is, from the address.
async function companyFor(slug: string): Promise<string | undefined> {
  return (await getCompanySummaries()).find((c) => slugifyCompany(c.company) === slug)?.company;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const companyName = await companyFor(slug);

  if (!companyName) {
    return { title: "Company Not Found | Reblet" };
  }

  const { title, description } = companySeo(companyName, await getCompanyJobs(companyName));

  return {
    title: `${title} | Reblet`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://www.reblet.com/companies/${slug}`,
      siteName: "Reblet",
    },
    alternates: {
      canonical: `https://www.reblet.com/companies/${slug}`,
    },
  };
}

interface Job {
  slug: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  snippet: string;
  experienceType?: string;
  createdAt?: string;
}

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const name = await companyFor(slug);
  const companyJobs: Job[] = name ? await getCompanyJobs(name) : [];

  if (companyJobs.length === 0) {
    notFound();
  }

  const companyName = companyJobs[0].company;
  const locations = [
    ...new Set(
      companyJobs.map((j: Job) => j.location).filter(Boolean) as string[]
    ),
  ];

  const intro = listIntro("roles", companyJobs.length, {
    companies: [],
    companyCount: 1,
    pay: payRange(companyJobs.map((j) => j.salary || ""), "USD"),
    remote: companyJobs.filter((j) => /remote/i.test(j.location)).length,
    // Left out: a page saved for hours can't say what was posted "this week".
    newWeek: 0,
  }).replace(" from one company.", ` at ${companyName}.`);
  // The lists by role that this company's jobs are in, the ones it has most of first.
  const roleCounts = new Map<string, number>();
  for (const j of companyJobs) for (const r of rolesOf(j.title, j.experienceType)) roleCounts.set(r.slug, (roleCounts.get(r.slug) ?? 0) + 1);
  const roles = [...roleCounts].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([role]) => ({ href: `/jobs/roles/${role}`, label: `${roleJobs(ROLE_BY_SLUG.get(role)!)} at all companies` }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd([["Companies", "/companies"], [companyName, `/companies/${slug}`]])) }}
      />
      <main className="min-h-screen bg-white dark:bg-[#09090b]">
        <div className="mx-auto max-w-3xl flex flex-col min-h-screen">
          <nav className="flex items-center gap-3 px-6 py-5 border-b border-gray-100 dark:border-white/10">
            <Link
              href="/companies"
              className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5" />
                <path d="M12 19l-7-7 7-7" />
              </svg>
              Companies
            </Link>
          </nav>

          <div className="px-6 py-8 border-b border-gray-100 dark:border-white/10">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight dark:text-zinc-100">
              {companyName} Jobs &amp; Careers
            </h1>
            <p className="text-sm text-gray-500 mt-1 dark:text-zinc-400">
              {intro}
            </p>
            <p className="text-sm text-gray-400 mt-1 dark:text-zinc-500">
              {locations.slice(0, 12).join(" · ")}{locations.length > 12 ? ` and ${locations.length - 12} more places` : ""}
            </p>
          </div>

          <div className="flex-1 px-6 py-6 flex flex-col gap-3">
            {companyJobs.map((job: Job) => (
              <Link
                key={job.slug}
                href={`/jobs/${job.slug}`}
                prefetch={false}
                className="block p-4 rounded-xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all dark:border-white/10"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h2 className="text-base font-semibold text-gray-900 mb-1 dark:text-zinc-100">
                      {job.title}
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-zinc-400">{job.location}</p>
                  </div>
                  {job.salary && (
                    <span className="text-sm text-gray-500 font-medium whitespace-nowrap dark:text-zinc-400">
                      {formatSalary(job.salary)}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-400 mt-2 line-clamp-2 dark:text-zinc-500">
                  {cleanSnippet(job.snippet).slice(0, 120)}...
                </p>
              </Link>
            ))}
          </div>
          {roles.length > 0 && (
            <div className="px-6 pb-12">
              <LinkGrid title="More jobs like these" links={roles} />
            </div>
          )}
        </div>
      </main>
    </>
  );
}
