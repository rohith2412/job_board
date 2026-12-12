import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import type { Types } from "mongoose";
import { getViewer, toPublicUser } from "@/lib/social";
import { User } from "@/models/User";
import { findCommunityBySlug } from "@/lib/communities";
import { Community } from "@/models/Community";
import { CommunityMember } from "@/models/CommunityMember";

const PAGE = 50;

// The members, admin first, then newest: { people: [{ ...user, role, isMe }], nextCursor }. ?cursor= for more.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/communities/[slug]/members">) {
  await connection();
  const { slug } = await ctx.params;
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!community) return NextResponse.json({ error: "Community not found" }, { status: 404 });
  const page = Math.max(0, Number(req.nextUrl.searchParams.get("cursor")) || 0);
  const rows = (await CommunityMember.find({ community: community._id })
    .sort({ role: -1, createdAt: -1, _id: -1 }) // "owner" sorts after "member", so -1 puts the admin first
    .skip(page * PAGE)
    .limit(PAGE + 1)
    .select("user role")
    .lean()) as unknown as { user: Types.ObjectId; role: "owner" | "member" }[];
  const users = (await User.find({ _id: { $in: rows.slice(0, PAGE).map((r) => r.user) } }).select("name image bio email").lean()) as unknown as {
    _id: Types.ObjectId;
    name: string;
    image?: string;
    bio?: string;
    email: string;
  }[];
  const byId = new Map(users.map((u) => [String(u._id), toPublicUser(u)]));
  const people = rows
    .slice(0, PAGE)
    .filter((r) => byId.has(String(r.user)))
    .map((r) => ({ ...byId.get(String(r.user))!, role: r.role, isMe: viewer?.id === String(r.user) }));
  return NextResponse.json({ people, nextCursor: rows.length > PAGE ? String(page + 1) : null }, { headers: { "Cache-Control": "no-store" } });
}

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
