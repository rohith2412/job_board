import type { Metadata } from "next";
import { FilteredJobsPage } from "@/lib/filtered-jobs";

export const instant = false;

export const metadata: Metadata = {
  title: "New Grad Software Engineer Jobs 2027: Entry-Level SWE Roles | Reblet",
  description:
    "Entry-level and new grad 2027 software engineer jobs in the US, Canada and remote, many with posted salaries. Reviewed listings with direct apply links.",
  openGraph: {
    title: "New Grad Software Engineer Jobs 2027: Entry-Level SWE Roles",
    description:
      "Entry-level and new grad 2027 software engineer jobs in the US, Canada and remote, many with posted salaries. Reviewed listings with direct apply links.",
    type: "website",
    url: "https://www.reblet.com/jobs/new-grad",
    siteName: "Reblet",
  },
  alternates: {
    canonical: "https://www.reblet.com/jobs/new-grad",
  },
};

export default function NewGradPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  return (
    <FilteredJobsPage
      filters={{ experienceType: "Full-time" }}
      searchParams={searchParams}
      heading="New Grad Software Engineer Jobs"
      subheading="Full-time roles for recent grads and entry-level engineers."
    />
  );
}
