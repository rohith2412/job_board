import type { Metadata } from "next";
import { FollowRoute, followMetadata } from "../follow-page";

// Rendered per request from the user id, like the profile itself.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/feed/u/[id]/following">): Promise<Metadata> {
  return followMetadata((await params).id, "following");
}

export default async function Page({ params }: PageProps<"/feed/u/[id]/following">) {
  return <FollowRoute id={(await params).id} tab="following" />;
}
