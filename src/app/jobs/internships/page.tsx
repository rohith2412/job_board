import type { Metadata } from "next";
import { FilteredJobsPage } from "@/lib/filtered-jobs";

export const instant = false;

export const metadata: Metadata = {
  title: "Software Engineering Internships Summer 2027 (US & Canada) | Reblet",
  description:
    "Open summer 2027 software engineering, ML, data and embedded internships and co-ops in the US, Canada and remote, with pay ranges and direct apply links.",
  openGraph: {
    title: "Software Engineering Internships Summer 2027 (US & Canada)",
    description:
      "Open summer 2027 software engineering, ML, data and embedded internships and co-ops in the US, Canada and remote, with pay ranges and direct apply links.",
    type: "website",
    url: "https://www.reblet.com/jobs/internships",
    siteName: "Reblet",
  },
  alternates: {
    canonical: "https://www.reblet.com/jobs/internships",
  },
};

export default function InternshipsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  return (
    <FilteredJobsPage
      filters={{ experienceType: "Internship" }}
      searchParams={searchParams}
      heading="Software Engineering Internships"
      subheading="Internship openings at tech companies. We add new ones as we find them."
    />
  );
}
