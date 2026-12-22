import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getFeaturedJobsCount, getPlace } from "@/lib/data";
import { FilteredJobsPage, listMetadata } from "@/lib/filtered-jobs";
import { MIN_COMBO_JOBS, placeName, ROLE_BY_SLUG, roleJobs } from "@/lib/job-lists";
import { placePath, placeRoleLinks, rolePath, rolePlaceLinks } from "@/lib/list-links";

export const instant = false;

type Props = { params: Promise<{ role: string; place: string }>; searchParams: Promise<Record<string, string | undefined>> };

async function find(params: Props["params"]) {
  const p = await params;
  return { role: ROLE_BY_SLUG.get(p.role), place: await getPlace(p.place), slug: p.place };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { role, place } = await find(params);
  if (!role || !place) return { title: "Not found | Reblet", robots: { index: false } };
  const total = await getFeaturedJobsCount({ listRole: role.slug, listPlace: place.slug });
  const jobs = roleJobs(role);
  return listMetadata({
    path: place.slug === "united-states" ? rolePath(role.slug) : rolePath(role.slug, place.slug),
    title: `${total.toLocaleString("en-US")} ${jobs} in ${place.name}`,
    description: `${jobs} open now in ${place.name}, from company career pages, updated daily. See who is hiring and what they pay, then apply directly.`,
    total,
    searchParams,
    min: MIN_COMBO_JOBS,
  });
}

export default async function RolePlacePage({ params, searchParams }: Props) {
  const { role, place, slug } = await find(params);
  if (!role || !place) notFound();
  // Nearly the same jobs as the role's own page.
  if (place.slug === "united-states") permanentRedirect(rolePath(role.slug));
  if (place.slug !== slug) permanentRedirect(rolePath(role.slug, place.slug));
  const jobs = roleJobs(role);
  const [places, roles] = await Promise.all([rolePlaceLinks(role.slug, place.kind === "city" ? ["city"] : ["country", "region"], 12, place.slug), placeRoleLinks(place, 12, role.slug)]);
  return (
    <FilteredJobsPage
      filters={{ listRole: role.slug, listPlace: place.slug }}
      searchParams={searchParams}
      path={rolePath(role.slug, place.slug)}
      heading={`${jobs} in ${place.name}`}
      what={`${jobs.replace(/ Jobs$/, " jobs")} in ${place.name}`}
      currency={place.country === "CA" ? "CAD" : "USD"}
      crumbs={[["Roles", "/jobs/roles"], [jobs, rolePath(role.slug)]]}
      base={`roles=${role.slug}&location=${encodeURIComponent(placeName(place)[0])}`}
      links={[
        { title: `Other jobs in ${place.short}`, links: [{ href: placePath(place.slug), label: `All jobs in ${place.name}`, count: place.jobs }, ...roles] },
        { title: `${jobs} elsewhere`, links: places },
      ]}
    />
  );
}
