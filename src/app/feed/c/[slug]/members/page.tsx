import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { findCommunityBySlug as findBySlug } from "@/lib/communities";
import MembersView from "./MembersView";

export const instant = false;

// The page and its metadata look the community up once per request.
const findCommunityBySlug = cache(findBySlug);

export async function generateMetadata({ params }: PageProps<"/feed/c/[slug]/members">): Promise<Metadata> {
  await connection();
  const community = await findCommunityBySlug((await params).slug);
  if (!community) return { title: "Community not found | Reblet", robots: { index: false } };
  return { title: { absolute: `Members of ${community.name} | Reblet` }, robots: { index: false, follow: true } };
}

export default async function MembersPage({ params }: PageProps<"/feed/c/[slug]/members">) {
  await connection();
  const community = await findCommunityBySlug((await params).slug);
  if (!community) notFound();
  return <MembersView slug={community.slug} name={community.name} count={community.memberCount ?? 0} />;
}
