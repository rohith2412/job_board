import type { Metadata } from "next";
import { getFeaturedJobsCount, type JobFilters } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { roleLinks } from "@/lib/list-links";

export const instant = false;

const PATH = "/jobs/internships";
const FILTERS: JobFilters = { experienceType: "Internship" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return listMetadata({
    path: PATH,
    title: "Summer 2027 Internships: Software Engineering, Data & More",
    description: "Open summer 2027 internships and co-ops in the US, Canada and remote: software engineering, data, AI, hardware, business and more, with pay and apply links.",
    total: await getFeaturedJobsCount(FILTERS),
    searchParams,
  });
}

export default async function InternshipsPage({ searchParams }: Props) {
  const fields = (await roleLinks()).filter((l) => l.href.endsWith("-internships"));
  return (
    <FilteredJobsPage
      filters={FILTERS}
      searchParams={searchParams}
      path={PATH}
      heading="Summer 2027 Internships: Software Engineering, Data & More"
      what="internships and co-ops"
      base="type=Internship"
      links={[{ title: "Internships by field", links: fields }]}
    />
  );
}
