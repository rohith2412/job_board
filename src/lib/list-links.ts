// The links between list pages: from a role to its places, from a place to its roles, and back. Only to lists with
// enough jobs to be worth a visit, which are the ones search engines are told about. Each short answer is kept for every
// running copy of the site: working one out goes through every place there is.
import { cacheLife } from "next/cache";
import type { GridLink } from "@/components/LinkGrid";
import { getPlaces, getRoleCounts, getRolePlaceCounts } from "@/lib/data";
import { MIN_COMBO_JOBS, MIN_LIST_JOBS, ROLE_BY_SLUG, roleJobs, type ListPlace, type PlaceInfo } from "@/lib/job-lists";

export const rolePath = (role: string, place?: string) => `/jobs/roles/${role}${place ? `/${place}` : ""}`;
export const placePath = (place: string) => `/jobs/in/${place}`;

export async function roleLinks(limit = 100, exclude?: string): Promise<GridLink[]> {
  "use cache: remote";
  cacheLife("hours");
  return (await getRoleCounts())
    .filter((r) => r.jobs >= MIN_LIST_JOBS && r.slug !== exclude)
    .slice(0, limit)
    .map((r) => ({ href: rolePath(r.slug), label: roleJobs(ROLE_BY_SLUG.get(r.slug)!), count: r.jobs }));
}

export async function placeLinks(kinds: ListPlace["kind"][], limit = 100, exclude?: string): Promise<GridLink[]> {
  "use cache: remote";
  cacheLife("hours");
  return (await getPlaces())
    .filter((p) => kinds.includes(p.kind) && p.jobs >= MIN_LIST_JOBS && p.slug !== exclude)
    .slice(0, limit)
    .map((p) => ({ href: placePath(p.slug), label: `Jobs in ${p.name}`, count: p.jobs }));
}

// A role's places.
export async function rolePlaceLinks(role: string, kinds: ListPlace["kind"][], limit: number, exclude?: string): Promise<GridLink[]> {
  "use cache: remote";
  cacheLife("hours");
  const [counts, places] = await Promise.all([getRolePlaceCounts(role), getPlaces()]);
  return counts
    .flatMap((c) => {
      const p = places.find((x) => x.slug === c.place);
      return p && kinds.includes(p.kind) && c.jobs >= MIN_COMBO_JOBS && p.slug !== exclude ? [{ href: rolePath(role, p.slug), label: `${roleJobs(ROLE_BY_SLUG.get(role)!)} in ${p.name}`, count: c.jobs }] : [];
    })
    .slice(0, limit);
}

// A place's roles.
export async function placeRoleLinks(place: PlaceInfo, limit: number, exclude?: string): Promise<GridLink[]> {
  "use cache: remote";
  cacheLife("hours");
  return (await getRoleCounts(place.slug))
    .filter((r) => r.jobs >= MIN_COMBO_JOBS && r.slug !== exclude)
    .slice(0, limit)
    .map((r) => {
      const jobs = roleJobs(ROLE_BY_SLUG.get(r.slug)!);
      // A role across the whole US is the role's own page.
      return place.slug === "united-states" ? { href: rolePath(r.slug), label: jobs } : { href: rolePath(r.slug, place.slug), label: `${jobs} in ${place.short}`, count: r.jobs };
    });
}
