import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer, toPublicUser } from "@/lib/social";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { Follow } from "@/models/Follow";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

// Public profile: name, photo, bio, counts, and whether the viewer follows them.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/users/[id]">) {
  await connection();
  const { id } = await ctx.params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  await connectDB();
  const user = (await User.findById(id).select("name image bio email createdAt").lean()) as
    | { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string; createdAt: Date }
    | null;
  if (!user) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  if (isAiEmailAddress(user.email) && !(await getShowAiContent())) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  const viewer = await getViewer();
  const [posts, followers, following, followedByMe] = await Promise.all([
    Post.countDocuments({ author: id }),
    Follow.countDocuments({ following: id }),
    Follow.countDocuments({ follower: id }),
    viewer && viewer.id !== id ? Follow.exists({ follower: viewer.id, following: id }) : Promise.resolve(null),
  ]);
  return NextResponse.json(
    {
      user: { ...toPublicUser(user), joinedAt: user.createdAt.toISOString() },
      counts: { posts, followers, following },
      followedByMe: Boolean(followedByMe),
      isMe: viewer?.id === id,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
