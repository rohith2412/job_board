import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFeaturedJobsCount } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { ROLE_BY_SLUG, roleJobs } from "@/lib/job-lists";
import { roleLinks, rolePath, rolePlaceLinks } from "@/lib/list-links";

export const instant = false;

type Props = { params: Promise<{ role: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const role = ROLE_BY_SLUG.get((await params).role);
  if (!role) return { title: "Not found | Reblet", robots: { index: false } };
  const total = await getFeaturedJobsCount({ listRole: role.slug });
  const jobs = roleJobs(role);
  return listMetadata({
    path: rolePath(role.slug),
    title: `${total.toLocaleString("en-US")} ${jobs} Open Now, Worldwide`,
    description: `${jobs} open now in every country and remote, read from company career pages daily. See pay and places, then apply on the company's site.`,
    total,
    searchParams,
  });
}

export default async function RolePage({ params, searchParams }: Props) {
  const role = ROLE_BY_SLUG.get((await params).role);
  if (!role) notFound();
  const jobs = roleJobs(role);
  const [regions, cities, roles] = await Promise.all([rolePlaceLinks(role.slug, ["country", "region"], 15), rolePlaceLinks(role.slug, ["city"], 18), roleLinks(12, role.slug)]);
  return (
    <FilteredJobsPage
      filters={{ listRole: role.slug }}
      searchParams={searchParams}
      path={rolePath(role.slug)}
      heading={jobs}
      what={jobs.replace(/ Jobs$/, " jobs")}
      crumbs={[["Roles", "/jobs/roles"]]}
      base={`roles=${role.slug}`}
      links={[
        { title: `${jobs} by city`, links: cities },
        { title: `${jobs} by state, province and country`, links: regions },
        { title: "What they pay", links: [{ href: `/salaries/${role.slug}`, label: `${role.name} salaries` }] },
        { title: "Other roles", links: roles },
      ]}
    />
  );
}
