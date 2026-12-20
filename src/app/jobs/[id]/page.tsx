import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getJobBySlug, getNewestFeaturedSlugs, getAdjacentJobs, getCompanyLogo, getRelatedJobs } from "@/lib/data";
import { cleanSnippet, formatSalary, slugifyCompany } from "@/lib/utils";
import { parseJobLocation, salaryCurrency } from "@/lib/job-location";
import { prettyLocation } from "@/lib/place-names";
import JobView from "@/components/JobView";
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
  const jobType = job.experienceType || (/intern/i.test(job.title) ? "Internship" : "");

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

  // The page is laid out by a client component handed only the job's own text. It's rendered here into the same HTML
  // as before; what shrinks is the copy of the page Next stores beside the HTML (three times per page), which
  // otherwise repeats every class name and icon. Vercel bills each stored page by size.
  const text = job.description || snippet;
  return (
    <JobView
      id={id}
      slug={job.slug}
      title={job.title}
      company={job.company}
      companySlug={companySlug}
      logo={companyLogo}
      location={job.location ? prettyLocation(job.location) : ""}
      salary={job.salary ? formatSalary(job.salary) : ""}
      type={jobType}
      remote={!!parsedLocation.remote}
      createdAt={job.createdAt || ""}
      text={text}
      applyHref={job.source === "company" && !job.applyUrl ? null : job.applyUrl || job.link}
      prev={adjacent.prev}
      next={adjacent.next}
      related={related.map((r) => ({
        slug: r.slug,
        title: r.title,
        location: r.location,
        ...(r.company !== job.company && { company: r.company, logo: logos[r.company] }),
      }))}
      // The description is sent once: left empty here when it's the text above.
      jsonLd={{ ...jsonLd, description: jsonLd.description === text ? "" : jsonLd.description }}
    />
  );
}
