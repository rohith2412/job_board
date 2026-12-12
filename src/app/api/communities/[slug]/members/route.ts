import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { findCommunityBySlug } from "@/lib/communities";
import { Community } from "@/models/Community";
import { CommunityMember } from "@/models/CommunityMember";

// Join a community. Every community is public, so anyone signed in can join.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/communities/[slug]/members">) {
  await connection();
  const { slug } = await ctx.params;
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!viewer) return NextResponse.json({ error: "Sign in to join" }, { status: 401 });
  if (!community) return NextResponse.json({ error: "Community not found" }, { status: 404 });
  const res = await CommunityMember.updateOne(
    { community: community._id, user: viewer.id },
    { $setOnInsert: { community: community._id, user: viewer.id, role: "member" } },
    { upsert: true }
  );
  if (res.upsertedCount) await Community.updateOne({ _id: community._id }, { $inc: { memberCount: 1 } });
  const fresh = (await Community.findById(community._id).select("memberCount").lean()) as { memberCount: number } | null;
  return NextResponse.json({ joined: true, memberCount: fresh?.memberCount ?? 0 });
}

// Leave a community. The creator can't leave the one they run.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/communities/[slug]/members">) {
  await connection();
  const { slug } = await ctx.params;
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!community) return NextResponse.json({ error: "Community not found" }, { status: 404 });
  if (String(community.owner) === viewer.id) return NextResponse.json({ error: "You created this community, so you can't leave it" }, { status: 400 });
  const res = await CommunityMember.deleteOne({ community: community._id, user: viewer.id });
  if (res.deletedCount) {
    await Community.updateOne({ _id: community._id }, { $inc: { memberCount: -1 } });
    await Community.updateOne({ _id: community._id, memberCount: { $lt: 0 } }, { $set: { memberCount: 0 } });
  }
  const fresh = (await Community.findById(community._id).select("memberCount").lean()) as { memberCount: number } | null;
  return NextResponse.json({ joined: false, memberCount: fresh?.memberCount ?? 0 });
}
