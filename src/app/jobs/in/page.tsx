import type { Metadata } from "next";
import ListHub from "@/components/ListHub";
import { placeLinks } from "@/lib/list-links";

const title = "Jobs by City, State and Province";
const description = "Browse open jobs by place: cities, US states and Canadian provinces, with how many jobs each has right now.";

export const metadata: Metadata = {
  title: `${title} | Reblet`,
  description,
  openGraph: { title, description, type: "website", url: "https://www.reblet.com/jobs/in", siteName: "Reblet" },
  alternates: { canonical: "https://www.reblet.com/jobs/in" },
};

export default async function PlacesPage() {
  const [countries, regions, cities] = await Promise.all([placeLinks(["country"]), placeLinks(["region"]), placeLinks(["city"], 300)]);
  return (
    <ListHub
      path="/jobs/in"
      title={title}
      intro="Where the open jobs on Reblet are. A job open in several places is in each of their lists."
      groups={[
        { title: "Countries", links: countries },
        { title: "States and provinces", links: regions },
        { title: "Cities", links: cities },
      ]}
    />
  );
}
