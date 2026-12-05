import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer, toPublicUser } from "@/lib/social";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

const PAGE = 30;

// The people who follow a profile (?type=followers) or whom it follows (?type=following), newest first,
// 30 at a time (?cursor= from the previous page). Each person says whether the viewer follows them.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/feed/users/[id]/connections">) {
  await connection();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  const type = req.nextUrl.searchParams.get("type") === "following" ? "following" : "followers";
  const cursor = req.nextUrl.searchParams.get("cursor");
  await connectDB();

  // Followers of id: rows where following = id, and the person is the follower. Following: the reverse.
  const mine = type === "followers" ? "following" : "follower";
  const theirs = type === "followers" ? "follower" : "following";
  const filter: Record<string, unknown> = { [mine]: id };
  if (cursor && isValidObjectId(cursor)) filter._id = { $lt: cursor };
  const rows = (await Follow.find(filter).sort({ _id: -1 }).limit(PAGE + 1).select(theirs).lean()) as unknown as ({ _id: Types.ObjectId } & Record<string, Types.ObjectId>)[];
  const page = rows.slice(0, PAGE);
  const ids = page.map((r) => r[theirs]);

  const [users, viewer, showAi] = await Promise.all([
    User.find({ _id: { $in: ids } }).select("name image bio email").lean() as unknown as Promise<
      { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string }[]
    >,
    getViewer(),
    getShowAiContent(),
  ]);
  const byId = new Map(users.map((u) => [String(u._id), u]));
  const followedByMe = viewer
    ? new Set(
        ((await Follow.find({ follower: viewer.id, following: { $in: ids } }).select("following").lean()) as unknown as { following: Types.ObjectId }[]).map((f) =>
          String(f.following)
        )
      )
    : new Set<string>();

  const people = ids
    .map((uid) => byId.get(String(uid)))
    .filter((u) => u !== undefined)
    .filter((u) => showAi || !isAiEmailAddress(u.email))
    .map((u) => ({ ...toPublicUser(u), followedByMe: followedByMe.has(String(u._id)), isMe: viewer?.id === String(u._id) }));

  return NextResponse.json(
    { people, nextCursor: rows.length > PAGE ? String(page[page.length - 1]._id) : null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
