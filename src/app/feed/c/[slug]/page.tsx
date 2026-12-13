import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { findCommunityBySlug as findBySlug, isCommunityMember, toPublicCommunity } from "@/lib/communities";
import CommunityView from "./CommunityView";

// Rendered per request: membership and ownership depend on who's looking.
export const instant = false;

// The page and its metadata look the community up once per request.
const findCommunityBySlug = cache(findBySlug);

export async function generateMetadata({ params }: PageProps<"/feed/c/[slug]">): Promise<Metadata> {
  await connection();
  const community = await findCommunityBySlug((await params).slug);
  if (!community) return { title: "Community not found | Reblet", robots: { index: false } };
  return {
    title: { absolute: `${community.name} | Reblet communities` },
    description: community.about || `Join ${community.name} on Reblet.`,
    alternates: { canonical: `/feed/c/${community.slug}` },
  };
}

export default async function CommunityPage({ params }: PageProps<"/feed/c/[slug]">) {
  await connection();
  const [community, viewer] = await Promise.all([findCommunityBySlug((await params).slug), getViewer()]);
  if (!community) notFound();
  const joined = viewer ? await isCommunityMember(community._id, viewer.id) : false;
  return <CommunityView initial={toPublicCommunity(community, viewer?.id ?? null, joined)} />;
}
