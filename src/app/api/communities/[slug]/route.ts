import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { findCommunityBySlug, isCommunityMember, toPublicCommunity } from "@/lib/communities";
import { Community, COMMUNITY_ABOUT_MAX, COMMUNITY_RULES_MAX } from "@/models/Community";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/communities/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!community) return NextResponse.json({ error: "Community not found" }, { status: 404 });
  const joined = viewer ? await isCommunityMember(community._id, viewer.id) : false;
  return NextResponse.json({ community: toPublicCommunity(community, viewer?.id ?? null, joined) }, { headers: { "Cache-Control": "no-store" } });
}

// The owner edits the description and the posting rules: { about?, rules? }.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/communities/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!community) return NextResponse.json({ error: "Community not found" }, { status: 404 });
  if (String(community.owner) !== viewer.id) return NextResponse.json({ error: "Only the community's creator can change this" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const update: { about?: string; rules?: string } = {};
  if (typeof body.about === "string") {
    const about = body.about.replace(/\s+/g, " ").trim();
    if (about.length > COMMUNITY_ABOUT_MAX) return NextResponse.json({ error: `Keep the description under ${COMMUNITY_ABOUT_MAX} characters` }, { status: 400 });
    update.about = about;
  }
  if (typeof body.rules === "string") {
    const rules = body.rules.replace(/\r\n/g, "\n").trim();
    if (rules.length > COMMUNITY_RULES_MAX) return NextResponse.json({ error: `Keep the rules under ${COMMUNITY_RULES_MAX} characters` }, { status: 400 });
    update.rules = rules;
  }
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  await Community.updateOne({ _id: community._id }, { $set: update });
  return NextResponse.json({ community: toPublicCommunity({ ...community, ...update }, viewer.id, true) });
}
