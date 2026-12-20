import type { Metadata } from "next";
import { getFeaturedJobsCount, type JobFilters } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { placeLinks, roleLinks } from "@/lib/list-links";

export const instant = false;

const PATH = "/jobs/new-grad";
// Read from titles: most full-time jobs are for people with years behind them, and don't belong here.
const FILTERS: JobFilters = { level: "Entry level" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return listMetadata({
    path: PATH,
    title: "New Grad & Entry-Level Jobs 2027: Software Engineer & More",
    description: "New grad and entry-level jobs for 2027 in the US, Canada and remote: software engineer, data, sales, finance and more, many with pay, with direct apply links.",
    total: await getFeaturedJobsCount(FILTERS),
    searchParams,
  });
}

export default async function NewGradPage({ searchParams }: Props) {
  const [roles, cities] = await Promise.all([roleLinks(12), placeLinks(["city"], 12)]);
  return (
    <FilteredJobsPage
      filters={FILTERS}
      searchParams={searchParams}
      path={PATH}
      heading="New Grad & Entry-Level Jobs 2027"
      what="new grad and entry-level jobs"
      base="level=Entry+level"
      links={[{ title: "All jobs by role", links: roles }, { title: "All jobs by city", links: cities }]}
    />
  );
}
