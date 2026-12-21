import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getFeaturedJobsCount, getPlaces } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { findPlace } from "@/lib/job-lists";
import { countryByCode } from "@/lib/world-countries";
import { placeLinks, placePath, placeRoleLinks } from "@/lib/list-links";

export const instant = false;

type Props = { params: Promise<{ location: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const place = findPlace(await getPlaces(), (await params).location);
  if (!place) return { title: "Not found | Reblet", robots: { index: false } };
  const total = await getFeaturedJobsCount({ listPlace: place.slug });
  return listMetadata({
    path: placePath(place.slug),
    title: `Jobs in ${place.name}: ${total.toLocaleString("en-US")} Open Now`,
    description: `Jobs open now in ${place.name}: engineering, sales, product, operations, internships and more, from company career pages, updated daily.`,
    total,
    searchParams,
  });
}

export default async function LocationJobsPage({ params, searchParams }: Props) {
  const { location } = await params;
  const place = findPlace(await getPlaces(), location);
  if (!place) notFound();
  if (place.slug !== location) permanentRedirect(placePath(place.slug));
  const [roles, cities, regions] = await Promise.all([placeRoleLinks(place, 24), placeLinks(["city"], 12, place.slug), placeLinks(["country", "region"], 12, place.slug)]);
  return (
    <FilteredJobsPage
      filters={{ listPlace: place.slug }}
      searchParams={searchParams}
      path={placePath(place.slug)}
      heading={`Jobs in ${place.name}`}
      what={`jobs in ${place.name}`}
      currency={place.country === "CA" ? "CAD" : (countryByCode(place.country)?.currency ?? "USD")}
      crumbs={[["Places", "/jobs/in"]]}
      base={place.kind === "country" ? `location=${encodeURIComponent(place.country === "CA" ? "Canada" : place.country === "US" ? "United States" : place.short)}` : `q=${encodeURIComponent(place.short.replace(/ State$/, ""))}`}
      links={[
        { title: `Jobs in ${place.short} by role`, links: roles },
        { title: "Other cities", links: cities },
        { title: "States, provinces and countries", links: regions },
      ]}
    />
  );
}
