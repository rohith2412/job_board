import type { Metadata } from "next";
import { getFeaturedJobsCount, type JobFilters } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { placeLinks, roleLinks } from "@/lib/list-links";

export const instant = false;

const PATH = "/jobs/remote";
const FILTERS: JobFilters = { remote: true };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return listMetadata({
    path: PATH,
    title: "Remote Jobs in the US & Canada: Software, Sales, Product & More",
    description: "Remote jobs open to people in the US and Canada: software engineering, product, sales, support, marketing, internships and more, from company career pages.",
    total: await getFeaturedJobsCount(FILTERS),
    searchParams,
  });
}

export default async function RemotePage({ searchParams }: Props) {
  const [roles, places] = await Promise.all([roleLinks(12), placeLinks(["country"])]);
  return (
    <FilteredJobsPage
      filters={FILTERS}
      searchParams={searchParams}
      path={PATH}
      heading="Remote Jobs in the US & Canada"
      what="remote jobs"
      base="remote=true"
      links={[{ title: "All jobs by role", links: roles }, { title: "All jobs by country", links: places }]}
    />
  );
}
