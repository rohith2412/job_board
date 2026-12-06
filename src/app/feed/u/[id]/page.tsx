import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfilePage, jsonLd, profileStructuredData, profileUrl } from "@/lib/post-seo";
import ProfileView from "./ProfileView";

// Profiles are rendered per request from the user id; nothing here can be prerendered.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/feed/u/[id]">): Promise<Metadata> {
  const { id } = await params;
  const page = await getProfilePage(id);
  if (!page) return { title: "Profile not found | Reblet", robots: { index: false } };
  const { user, counts } = page.profile;
  const plural = (n: number, w: string) => `${n.toLocaleString("en-US")} ${w}${n === 1 ? "" : "s"}`;
  const stats = `${plural(counts.posts, "post")} · ${plural(counts.followers, "follower")}`;
  const description = user.bio
    ? `${user.bio.replace(/\s+/g, " ").slice(0, 120)} · ${stats} on Reblet.`
    : `See what ${user.name} shares on Reblet, the community for students and tech professionals. ${stats}.`;
  return {
    title: { absolute: `${user.name} on Reblet` },
    description,
    alternates: { canonical: `/feed/u/${user.id}` },
    robots: page.indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "profile",
      url: profileUrl(user.id),
      siteName: "Reblet",
      title: `${user.name} on Reblet`,
      description,
      ...(user.image ? { images: [{ url: user.image, alt: user.name }] } : {}),
    },
    twitter: { card: "summary", title: `${user.name} on Reblet`, description },
  };
}

export default async function ProfilePage({ params }: PageProps<"/feed/u/[id]">) {
  const { id } = await params;
  const page = await getProfilePage(id);
  if (!page) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(profileStructuredData(page.profile, page.posts)) }} />
      <ProfileView id={id} initial={page.profile} initialPosts={page.posts} />
    </>
  );
}
