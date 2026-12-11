import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobBySlug, getAllFeaturedJobs, getAdjacentJobs, getCompanyLogos } from "@/lib/data";
import { cleanSnippet, formatSalary, slugifyCompany } from "@/lib/utils";
import { parseJobLocation, salaryCurrency } from "@/lib/job-location";
import PostedTime from "@/components/PostedTime";
import ApplyButton from "@/components/ApplyButton";
import AuthApplyButton from "@/components/AuthApplyButton";
import AuthJobCard from "@/components/AuthJobCard";
import JobDescription from "@/components/JobDescription";
import SharePrompt from "@/components/SharePrompt";
import ShareButton from "@/components/ShareButton";
import { jobSeoTitle, jobSeoDescription } from "@/lib/job-seo";

export async function generateStaticParams() {
  const jobs = await getAllFeaturedJobs();
  return jobs.map((job: { slug: string }) => ({ id: job.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const job = await getJobBySlug(id);

  if (!job) {
    return { title: "Job Not Found | Reblet" };
  }

  const title = jobSeoTitle(job);
  const description = jobSeoDescription(job);

  return {
    title: `${title} | Reblet`,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://www.reblet.com/jobs/${job.slug}`,
      siteName: "Reblet",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    alternates: {
      canonical: `https://www.reblet.com/jobs/${job.slug}`,
    },
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await getJobBySlug(id);

  if (!job) {
    notFound();
  }

  const [snippet, adjacent, companyLogo] = await Promise.all([
    Promise.resolve(cleanSnippet(job.snippet)),
    getAdjacentJobs(id),
    getCompanyLogos().then((logos) => logos[job.company] || ""),
  ]);
  const companySlug = slugifyCompany(job.company);

  const parsedLocation = parseJobLocation(job.location);

  const postedDate = job.createdAt
    ? new Date(job.createdAt).toISOString().split("T")[0]
    : "2026-10-25";

  const validThrough = job.createdAt
    ? new Date(new Date(job.createdAt).getTime() + 90 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0]
    : "2027-01-23";

  const employmentTypeMap: Record<string, string> = {
    "Full-time": "FULL_TIME",
    "Internship": "INTERN",
    "Co-op": "INTERN",
    "Contract": "CONTRACTOR",
    "Part-time": "PART_TIME",
  };

  const getEmploymentType = () => {
    if (employmentTypeMap[job.experienceType]) return employmentTypeMap[job.experienceType];
    const combined = `${job.experienceType} ${job.title}`.toLowerCase();
    if (/intern|co-op|coop/.test(combined)) return "INTERN";
    if (/contract/.test(combined)) return "CONTRACTOR";
    if (/part.?time/.test(combined)) return "PART_TIME";
    return "FULL_TIME";
  };

  const parseSalary = (salary: string) => {
    const nums = salary.match(/[\d,]+\.?\d*/g)?.map((n) => parseFloat(n.replace(/,/g, ""))) || [];
    let unitText = "YEAR";
    if (/\/\s*h(ou)?r\b|per hour|an hour|hourly/i.test(salary)) unitText = "HOUR";
    else if (/\/mo|per month|monthly/i.test(salary)) unitText = "MONTH";
    else if (/\/wk|per week|weekly/i.test(salary)) unitText = "WEEK";
    if (nums.length >= 2) {
      return { minValue: nums[0], maxValue: nums[1], unitText };
    }
    if (nums.length === 1) {
      return { value: nums[0], unitText };
    }
    return { value: salary, unitText };
  };

  const salaryData = job.salary ? parseSalary(job.salary) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title || "Software Engineering Position",
    description: snippet || job.title || "Software engineering role",
    datePosted: postedDate,
    validThrough,
    hiringOrganization: {
      "@type": "Organization",
      name: job.company || "Unknown",
      ...(job.company && { sameAs: `https://www.reblet.com/companies/${companySlug}` }),
    },
    ...(parsedLocation.places.length > 0 && {
      jobLocation: parsedLocation.places.map((place) => ({
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: place.locality,
          ...(place.region && { addressRegion: place.region }),
          addressCountry: place.country,
        },
      })),
    }),
    ...(parsedLocation.remote && {
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: parsedLocation.remoteCountries.map((country) => ({
        "@type": "Country",
        name: country,
      })),
    }),
    baseSalary: salaryData
      ? {
          "@type": "MonetaryAmount",
          currency: salaryCurrency(job.salary, parsedLocation),
          value: {
            "@type": "QuantitativeValue",
            ...salaryData,
          },
        }
      : undefined,
    employmentType: getEmploymentType(),
    url: `https://www.reblet.com/jobs/${job.slug}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="min-h-screen bg-gray-50/50 dark:bg-[#0f1113]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 overflow-hidden">
          <nav className="flex min-w-0 items-center gap-3 py-4 sm:py-5 relative z-10">
            <Link
              href="/jobs"
              className="-my-2 flex shrink-0 items-center gap-2 py-2 text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
              </svg>
              All Jobs
            </Link>
            <span className="text-gray-300 dark:text-zinc-600">/</span>
            <Link
              href={`/companies/${companySlug}`}
              className="text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors truncate"
            >
              {job.company}
            </Link>
          </nav>

          <div className="pb-8 pt-1 sm:py-10">
            <div className="w-full flex flex-col gap-5">
              {/* Desktop: arrows + card side by side. Mobile: card full width */}
              <div className="w-full flex items-center gap-3">
                {/* Left arrow - hidden on mobile */}
                {adjacent.prev ? (
                  <Link
                    href={`/jobs/${adjacent.prev.slug}`}
                    className="hidden sm:flex shrink-0 w-10 h-10 rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0f1113] items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-800 dark:hover:text-zinc-200 hover:border-gray-400 transition-colors"
                    title={adjacent.prev.title}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </Link>
                ) : (
                  <div className="hidden sm:block shrink-0 w-10 h-10" />
                )}

                {/* Card */}
                <AuthJobCard>
                  <div className="flex-1 min-w-0 bg-white dark:bg-[#0f1113] rounded-2xl border border-gray-200 dark:border-white/15 shadow-sm p-5 sm:p-12 flex flex-col gap-5 sm:gap-6">
                    <div className="flex items-center gap-3">
                      {companyLogo && (
                        <img
                          src={companyLogo}
                          alt={job.company}
                          className="w-12 h-12 rounded-xl object-contain bg-white dark:bg-[#0f1113] p-1 border border-gray-200 dark:border-white/15 flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/companies/${companySlug}`}
                          className="text-base font-semibold text-gray-700 dark:text-zinc-300 hover:text-gray-500 dark:hover:text-zinc-400 transition-colors"
                        >
                          {job.company}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-400 dark:text-zinc-500 mt-1">
                          {job.location && (
                            <span className="inline-flex items-start gap-1.5">
                              <svg className="mt-[0.25em] shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                                <circle cx="12" cy="10" r="3" />
                              </svg>
                              {job.location}
                            </span>
                          )}
                          {job.createdAt && <PostedTime date={job.createdAt} />}
                        </div>
                      </div>
                      <ShareButton title={job.title} company={job.company} slug={id} />
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-zinc-100 leading-tight tracking-tight break-words">
                      {job.title}
                    </h1>

                    {job.salary && (
                      <span className="text-base text-gray-500 dark:text-zinc-400 font-medium">{formatSalary(job.salary)}</span>
                    )}

                    {(job.description || snippet) && (
                      <JobDescription text={job.description || snippet} />
                    )}

                    {job.source === "company" && !job.applyUrl ? (
                      <ApplyButton slug={job.slug} />
                    ) : (
                      <a
                        href={job.applyUrl || job.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-apply-btn
                        className="mt-2 flex items-center justify-center gap-3 w-full py-3 sm:py-4 rounded-full transition-all text-black text-base sm:text-lg font-semibold border-2 border-black bg-green-400 shadow-[0_4px_0_0_#000] hover:shadow-[0_2px_0_0_#000] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]"
                      >
                        Apply
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M7 17L17 7" /><path d="M7 7h10v10" />
                        </svg>
                      </a>
                    )}
                  </div>
                </AuthJobCard>
                <SharePrompt title={job.title} company={job.company} slug={id} />

                {/* Right arrow - hidden on mobile */}
                {adjacent.next ? (
                  <Link
                    href={`/jobs/${adjacent.next.slug}`}
                    className="hidden sm:flex shrink-0 w-10 h-10 rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0f1113] items-center justify-center text-gray-400 dark:text-zinc-500 hover:text-gray-800 dark:hover:text-zinc-200 hover:border-gray-400 transition-colors"
                    title={adjacent.next.title}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </Link>
                ) : (
                  <div className="hidden sm:block shrink-0 w-10 h-10" />
                )}
              </div>

              {/* Mobile nav arrows - below card */}
              <div className="flex sm:hidden items-center justify-center gap-3">
                {adjacent.prev ? (
                  <Link
                    href={`/jobs/${adjacent.prev.slug}`}
                    className="press flex h-11 flex-1 items-center justify-center gap-2 px-5 rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0f1113] text-sm font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-800 dark:hover:text-zinc-200 hover:border-gray-400 transition-colors"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                    Prev
                  </Link>
                ) : (
                  <div className="flex-1" />
                )}
                {adjacent.next ? (
                  <Link
                    href={`/jobs/${adjacent.next.slug}`}
                    className="press flex h-11 flex-1 items-center justify-center gap-2 px-5 rounded-full border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0f1113] text-sm font-medium text-gray-600 dark:text-zinc-300 hover:text-gray-800 dark:hover:text-zinc-200 hover:border-gray-400 transition-colors"
                  >
                    Next
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </Link>
                ) : (
                  <div className="flex-1" />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
