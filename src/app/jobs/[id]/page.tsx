import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getJobBySlug, getNewestFeaturedSlugs, getAdjacentJobs, getCompanyLogo, getRelatedJobs } from "@/lib/data";
import { cleanSnippet, formatSalary, slugifyCompany } from "@/lib/utils";
import { parseJobLocation, salaryCurrency } from "@/lib/job-location";
import { prettyLocation } from "@/lib/place-names";
import PostedTime from "@/components/PostedTime";
import ApplyButton from "@/components/ApplyButton";
import SignInToApply from "@/components/SignInToApply";
import JobDescription from "@/components/JobDescription";
import ShareButton from "@/components/ShareButton";
import { jobSeoTitle, jobSeoDescription } from "@/lib/job-seo";

// Build only the newest jobs ahead of time; building every job page made deploys slow and fail at thousands of jobs.
// Any other job page is built on its first visit and cached.
export async function generateStaticParams() {
  const slugs = await getNewestFeaturedSlugs(50);
  return slugs.map((id) => ({ id }));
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

  const [snippet, adjacent, companyLogo, related] = await Promise.all([
    Promise.resolve(cleanSnippet(job.snippet)),
    getAdjacentJobs(id),
    getCompanyLogo(job.company),
    getRelatedJobs(id, job.company, job.experienceType),
  ]);
  // Logos for the related roles' companies, each cached on its own.
  const logos: Record<string, string> = Object.fromEntries(
    await Promise.all([...new Set(related.map((r) => r.company))].map(async (c) => [c, await getCompanyLogo(c)] as const)),
  );
  logos[job.company] = companyLogo;
  const jobUrl = `https://www.reblet.com/jobs/${job.slug}`;
  const jobType = job.experienceType || (/intern/i.test(job.title) ? "Internship" : "");

  // The apply button, full size in the card and compact in the side panel. Anyone can read the job; applying asks a
  // signed-out visitor to sign in first.
  const applyCta = (size: "lg" | "sm") => <SignInToApply job={{ title: job.title, company: job.company }}>{applyLink(size)}</SignInToApply>;
  const applyLink = (size: "lg" | "sm") =>
    job.source === "company" && !job.applyUrl ? (
      <ApplyButton slug={job.slug} />
    ) : (
      <a
        href={job.applyUrl || job.link}
        target="_blank"
        rel="noopener noreferrer"
        data-apply-btn
        className={`${APPLY} ${size === "lg" ? "mt-1 h-12 text-base sm:h-14" : "h-11 text-[15px]"}`}
      >
        Apply
        <svg width={size === "lg" ? 18 : 16} height={size === "lg" ? 18 : 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12h14" /><path d="M12 5l7 7-7 7" />
        </svg>
      </a>
    );
  const companySlug = slugifyCompany(job.company);

  const parsedLocation = parseJobLocation(prettyLocation(job.location));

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
      // Google shows the company's logo beside the listing in its job search.
      ...(/^https:\/\//.test(companyLogo) && { logo: companyLogo }),
    },
    ...(parsedLocation.places.length > 0 && {
      jobLocation: parsedLocation.places.map((place) => ({
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          ...(place.locality && { addressLocality: place.locality }),
          ...(place.region && { addressRegion: place.region }),
          addressCountry: place.country,
        },
      })),
    }),
    // "United States" with no city: the country is all Google can be told.
    ...(parsedLocation.places.length === 0 && !parsedLocation.remote && parsedLocation.countries.length > 0 && {
      jobLocation: parsedLocation.countries.map((country) => ({
        "@type": "Place",
        address: { "@type": "PostalAddress", addressCountry: country },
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
      <main className="min-h-screen bg-white dark:bg-[#09090b]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:max-w-6xl">
          <nav className="flex min-w-0 items-center gap-3 py-4 sm:py-5">
            <Link
              href="/jobs"
              className="-my-2 flex shrink-0 items-center gap-2 py-2 text-sm font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-800 dark:hover:text-zinc-200 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

          {/* The role on the left; on wide screens a sticky summary and related roles fill the right. */}
          <div className="grid gap-5 pb-10 pt-1 sm:pt-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8 lg:pb-16">
            <div className="flex min-w-0 flex-col gap-5">
              <article className={`${CARD} flex flex-col gap-5 p-5 sm:gap-6 sm:p-10`}>
                <div className="flex items-center gap-3">
                  <CompanyMark logo={companyLogo} company={job.company} />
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
                          <svg className="mt-[0.25em] shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {prettyLocation(job.location)}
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

                {(job.salary || jobType || parsedLocation.remote) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {job.salary && <span className={CHIP}>{formatSalary(job.salary)}</span>}
                    {jobType && <span className={CHIP}>{jobType}</span>}
                    {parsedLocation.remote && <span className={`${CHIP} !text-emerald-700 dark:!text-emerald-400`}>Remote</span>}
                  </div>
                )}

                {(job.description || snippet) && (
                  <JobDescription text={job.description || snippet} />
                )}

                {applyCta("lg")}
              </article>

              {/* Previous and next roles, with their titles */}
              {(adjacent.prev || adjacent.next) && (
                <div className="grid grid-cols-2 gap-3">
                  {adjacent.prev ? (
                    <Link href={`/jobs/${adjacent.prev.slug}`} className={`${CARD} press group flex flex-col gap-1 p-4 transition-colors hover:border-gray-300 dark:hover:border-white/25`}>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 dark:text-zinc-500">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
                        Previous
                      </span>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{adjacent.prev.title}</span>
                    </Link>
                  ) : (
                    <div />
                  )}
                  {adjacent.next ? (
                    <Link href={`/jobs/${adjacent.next.slug}`} className={`${CARD} press group flex flex-col items-end gap-1 p-4 text-right transition-colors hover:border-gray-300 dark:hover:border-white/25`}>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 dark:text-zinc-500">
                        Next
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
                      </span>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{adjacent.next.title}</span>
                    </Link>
                  ) : (
                    <div />
                  )}
                </div>
              )}
            </div>

            <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+20px)] lg:self-start">
              {/* At a glance (wide screens; phones already see all of this in the card above) */}
              <section aria-label="At a glance" className={`${CARD} hidden flex-col gap-4 p-5 lg:flex`}>
                <div className="flex items-center gap-3">
                  <CompanyMark logo={companyLogo} company={job.company} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-zinc-100">{job.company}</p>
                    <Link href={`/companies/${companySlug}`} className="text-xs font-medium text-gray-500 hover:text-gray-800 hover:underline dark:text-zinc-400 dark:hover:text-zinc-200">
                      View company
                    </Link>
                  </div>
                </div>
                <dl className="flex flex-col divide-y divide-gray-100 text-sm dark:divide-white/10">
                  {job.salary && <Fact label="Pay" value={formatSalary(job.salary)} />}
                  {jobType && <Fact label="Type" value={jobType} />}
                  {job.location && <Fact label="Location" value={prettyLocation(job.location)} />}
                  {parsedLocation.remote && <Fact label="Work" value="Remote" />}
                  {job.createdAt && <Fact label="Posted" value={<PostedTime date={job.createdAt} bare />} />}
                </dl>
                {applyCta("sm")}
              </section>

              {related.length > 0 && (
                <section aria-labelledby="related-roles" className={`${CARD} p-5`}>
                  <h2 id="related-roles" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">
                    {related.some((r) => r.company === job.company) ? `More at ${job.company}` : "Similar roles"}
                  </h2>
                  <ul className="-mx-2 mt-2 flex flex-col">
                    {related.map((r) => (
                      <li key={r.slug}>
                        <Link href={`/jobs/${r.slug}`} className="group flex items-start gap-3 px-2 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
                          <CompanyMark logo={logos[r.company]} company={r.company} size="xs" />
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-2 text-sm font-medium leading-snug text-gray-800 group-hover:text-gray-950 dark:text-zinc-200 dark:group-hover:text-white">{r.title}</span>
                            <span className="mt-0.5 block truncate text-xs text-gray-400 dark:text-zinc-500">
                              {[r.company !== job.company ? r.company : null, r.location].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href="/jobs" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white">
                    Browse all jobs
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                  </Link>
                </section>
              )}

              <section aria-labelledby="share-role" className={`${CARD} p-5`}>
                <h2 id="share-role" className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Know someone who&apos;d fit?</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-zinc-400">Send this role to a friend.</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(jobUrl)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>LinkedIn</a>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${job.title} at ${job.company} ${jobUrl}`)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>WhatsApp</a>
                  <a href={`https://x.com/intent/tweet?text=${encodeURIComponent(`${job.title} at ${job.company}`)}&url=${encodeURIComponent(jobUrl)}`} target="_blank" rel="noopener noreferrer" className={SHARE}>X</a>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}

// Square, thin-bordered and black and white, like the job list and the tracker.
const CARD = "border border-gray-200 bg-white dark:border-white/10 dark:bg-[#09090b]";
const CHIP = "inline-flex items-center border border-gray-200 px-2.5 py-1 text-[13px] font-medium text-gray-700 dark:border-white/15 dark:text-zinc-300";
const SHARE =
  "press flex h-10 items-center justify-center border border-gray-200 text-sm font-medium text-gray-700 transition-colors hover:border-gray-900 hover:text-gray-900 dark:border-white/15 dark:text-zinc-300 dark:hover:border-white dark:hover:text-white";
// The same Apply as the job list's cards: white, a black edge and a hard shadow that presses in.
const APPLY =
  "flex w-full items-center justify-center gap-2.5 border-2 border-black bg-white font-semibold text-black shadow-[0_4px_0_0_#000] transition-all hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000] active:translate-y-[4px] active:shadow-none dark:border-white dark:shadow-[0_4px_0_0_rgba(255,255,255,0.35)] dark:hover:shadow-[0_2px_0_0_rgba(255,255,255,0.35)]";

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-gray-400 dark:text-zinc-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-gray-800 dark:text-zinc-200">{value}</dd>
    </div>
  );
}

// The company's logo, or its first letter on a black square when there's no logo.
function CompanyMark({ logo, company, size = "md" }: { logo?: string; company: string; size?: "xs" | "sm" | "md" }) {
  const box = size === "xs" ? "h-8 w-8 text-xs" : size === "sm" ? "h-10 w-10 text-sm" : "h-12 w-12 text-base";
  return logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- company logos come from many hosts
    <img src={logo} alt="" className={`${box} shrink-0 border border-gray-200 bg-white object-contain p-1 dark:border-white/15`} />
  ) : (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center bg-gray-900 font-bold text-white dark:bg-white dark:text-black`}>
      {company.charAt(0)}
    </span>
  );
}
