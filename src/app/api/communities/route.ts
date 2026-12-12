import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { slugifyCommunity, toPublicCommunity, type CommunityDoc } from "@/lib/communities";
import { Community, COMMUNITY_ABOUT_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULES_MAX } from "@/models/Community";
import { CommunityMember } from "@/models/CommunityMember";

const MAX_OWNED = 10;

// Communities, biggest first, with whether the viewer has joined each. ?mine=1 lists only the ones they're in.
export async function GET(req: NextRequest) {
  await connection();
  await connectDB();
  const viewer = await getViewer();
  const mine = req.nextUrl.searchParams.get("mine") === "1";
  const memberships = viewer
    ? ((await CommunityMember.find({ user: viewer.id }).select("community").lean()) as unknown as { community: Types.ObjectId }[])
    : [];
  const joined = new Set(memberships.map((m) => String(m.community)));
  if (mine && !viewer) return NextResponse.json({ communities: [] });
  const filter = mine ? { _id: { $in: [...joined] } } : {};
  const docs = (await Community.find(filter).sort({ memberCount: -1, _id: -1 }).limit(100).lean()) as unknown as CommunityDoc[];
  return NextResponse.json(
    { communities: docs.map((c) => toPublicCommunity(c, viewer?.id ?? null, joined.has(String(c._id)))) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// Create a community: { name, about?, rules? }. The creator becomes its owner and first member.
export async function POST(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to create a community" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = String(body.name ?? "").replace(/\s+/g, " ").trim();
  const about = String(body.about ?? "").replace(/\s+/g, " ").trim();
  const rules = String(body.rules ?? "").replace(/\r\n/g, "\n").trim();

  if (name.length < 3 || name.length > COMMUNITY_NAME_MAX) return NextResponse.json({ error: `Name it in 3 to ${COMMUNITY_NAME_MAX} characters` }, { status: 400 });
  const base = slugifyCommunity(name);
  if (!base) return NextResponse.json({ error: "Use some letters or numbers in the name" }, { status: 400 });
  if (about.length > COMMUNITY_ABOUT_MAX) return NextResponse.json({ error: `Keep the description under ${COMMUNITY_ABOUT_MAX} characters` }, { status: 400 });
  if (rules.length > COMMUNITY_RULES_MAX) return NextResponse.json({ error: `Keep the rules under ${COMMUNITY_RULES_MAX} characters` }, { status: 400 });

  await connectDB();
  if ((await Community.countDocuments({ owner: viewer.id })) >= MAX_OWNED) {
    return NextResponse.json({ error: `You can run up to ${MAX_OWNED} communities` }, { status: 429 });
  }
  if (await Community.exists({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } })) {
    return NextResponse.json({ error: "A community with that name already exists" }, { status: 409 });
  }
  // The address is the name; a clash with another community's address gets a number on the end.
  let slug = base;
  for (let n = 2; await Community.exists({ slug }); n++) slug = `${base}-${n}`;

  const community = await Community.create({ name, slug, about, rules, owner: viewer.id, memberCount: 1 });
  await CommunityMember.create({ community: community._id, user: viewer.id, role: "owner" });
  return NextResponse.json({ community: toPublicCommunity(community.toObject(), viewer.id, true) });
}
