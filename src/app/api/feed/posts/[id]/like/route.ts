import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { findPost, getViewer } from "@/lib/social";
import { Post } from "@/models/Post";
import { PostLike } from "@/models/PostLike";
import { notify, unnotify } from "@/lib/notify";

// Toggles the viewer's like. The unique (post, user) index makes double taps safe.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]/like">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to like posts" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  let liked: boolean;
  try {
    await PostLike.create({ post: post._id, user: viewer.id });
    liked = true;
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    const removed = await PostLike.deleteOne({ post: post._id, user: viewer.id });
    liked = false;
    if (!removed.deletedCount) liked = true;
  }
  const updated = (await Post.findByIdAndUpdate(
    post._id,
    { $inc: { likeCount: liked ? 1 : -1 } },
    { returnDocument: "after", projection: { likeCount: 1 } }
  ).lean()) as { likeCount: number } | null;
  const event = { user: post.author, actor: viewer.id, type: "like_post" as const, post: post._id };
  if (liked) await notify(event);
  else await unnotify(event);
  return NextResponse.json({ liked, likeCount: Math.max(0, updated?.likeCount ?? 0) });
}
