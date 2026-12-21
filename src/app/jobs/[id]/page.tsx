import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getJobBySlug, getJobText, getNewestFeaturedSlugs, getAdjacentJobs, getCompanyLogo, getRelatedJobs } from "@/lib/data";
import { cleanSnippet, formatSalary, slugifyCompany } from "@/lib/utils";
import { parseJobLocation, salaryCurrency } from "@/lib/job-location";
import { prettyLocation } from "@/lib/place-names";
import JobView from "@/components/JobView";
import { jobSeoTitle, jobSeoDescription } from "@/lib/job-seo";
import { listsFor } from "@/lib/job-lists";
import { parsePay } from "@/lib/pay";

// The job boards the engine reads every few hours (lib/career-pages), closing what's gone.
const WATCHED_SOURCES = new Set(["Greenhouse", "Lever", "Ashby", "SmartRecruiters", "Workday", "Workable", "Recruitee", "BambooHR", "Personio", "Company career page"]);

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

  const snippet = cleanSnippet(job.snippet);
  const [fullText, adjacent, companyLogo, related] = await Promise.all([
    job.fullText ? getJobText(job.slug) : null,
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

  const day = (ms: number) => new Date(ms).toISOString().split("T")[0];
  const posted = job.createdAt ? new Date(job.createdAt).getTime() : null;
  // Jobs read from a company's own board leave the site when the company takes them down, so they carry no end date
  // (Google asks for none when it isn't known). Others are taken as open for 90 days.
  const watched = WATCHED_SOURCES.has(job.source);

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

  const pay = parsePay(job.salary);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title || "Software Engineering Position",
    description: fullText || snippet || job.title || "Software engineering role",
    ...(posted && { datePosted: day(posted), ...(!watched && { validThrough: day(posted + 90 * 24 * 60 * 60 * 1000) }) }),
    identifier: { "@type": "PropertyValue", name: job.company, value: job.slug },
    hiringOrganization: {
      "@type": "Organization",
      name: job.company || "Unknown",
      ...(job.company && { sameAs: `https://www.reblet.com/companies/${companySlug}` }),
      // Google shows the company's logo beside the listing in its job search.
      ...(/^https:\/\//.test(companyLogo) && { logo: companyLogo }),
    },
    ...(parsedLocation.places.length + parsedLocation.abroad.length > 0 && {
      jobLocation: [
        ...parsedLocation.places.map((place) => ({
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            ...(place.locality && { addressLocality: place.locality }),
            ...(place.region && { addressRegion: place.region }),
            addressCountry: place.country,
          },
        })),
        // Outside the US and Canada: the city when the label names one, and the country.
        ...parsedLocation.abroad.map((place) => ({
          "@type": "Place",
          address: { "@type": "PostalAddress", ...(place.locality && { addressLocality: place.locality }), addressCountry: place.country },
        })),
      ],
    }),
    // "United States" with no city: the country is all Google can be told.
    ...(parsedLocation.places.length + parsedLocation.abroad.length === 0 && !parsedLocation.remote && parsedLocation.countries.length > 0 && {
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
    ...(pay && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: pay.currency ?? salaryCurrency(job.salary, parsedLocation),
        value: { "@type": "QuantitativeValue", unitText: pay.unit, ...(pay.min === pay.max ? { value: pay.min } : { minValue: pay.min, maxValue: pay.max }) },
      },
    }),
    employmentType: getEmploymentType(),
    url: `https://www.reblet.com/jobs/${job.slug}`,
  };

  // The page is laid out by a client component handed only the job's own text. It's rendered here into the same HTML
  // as before; what shrinks is the copy of the page Next stores beside the HTML (three times per page), which
  // otherwise repeats every class name and icon. Vercel bills each stored page by size.
  const text = job.description || fullText || snippet;
  // A job with nowhere Google could place it isn't offered to Google's job search: a guessed country is worse than none.
  const placed = parsedLocation.places.length + parsedLocation.abroad.length + parsedLocation.countries.length + parsedLocation.remoteCountries.length > 0;
  const lists = listsFor(job.title, job.experienceType || "", job.location || "");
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
      jsonLd={placed ? { ...jsonLd, description: jsonLd.description === text ? "" : jsonLd.description } : null}
      lists={lists}
    />
  );
}
