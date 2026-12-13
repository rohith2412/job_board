import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfileSummary } from "@/lib/post-seo";
import FollowPage, { type FollowTab } from "@/components/feed/FollowPage";

const TITLE: Record<FollowTab, (name: string) => string> = {
  followers: (name) => `People following ${name}`,
  following: (name) => `People ${name} follows`,
};

// Shared by /feed/u/<id>/followers and /following. The lists aren't indexed; the profile is the page to find.
export async function followMetadata(id: string, tab: FollowTab): Promise<Metadata> {
  const profile = await getProfileSummary(id);
  if (!profile) return { title: "Profile not found | Reblet", robots: { index: false } };
  return {
    title: { absolute: `${TITLE[tab](profile.user.name)} | Reblet` },
    alternates: { canonical: `/feed/u/${id}` },
    robots: { index: false, follow: true },
  };
}

export async function FollowRoute({ id, tab }: { id: string; tab: FollowTab }) {
  const profile = await getProfileSummary(id);
  if (!profile) notFound();
  const { user, counts } = profile;
  return <FollowPage userId={id} name={user.name} tab={tab} counts={{ followers: counts.followers, following: counts.following }} />;
}
