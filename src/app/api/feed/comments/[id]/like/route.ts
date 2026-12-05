import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { notify, unnotify } from "@/lib/notify";
import { PostComment } from "@/models/PostComment";
import { CommentLike } from "@/models/CommentLike";

// Toggles the viewer's like on a comment.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/feed/comments/[id]/like">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to like comments" }, { status: 401 });
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  await connectDB();
  const comment = (await PostComment.findById(id).select("post author").lean()) as { _id: Types.ObjectId; post: Types.ObjectId; author: Types.ObjectId } | null;
  if (!comment) return NextResponse.json({ error: "Comment not found" }, { status: 404 });

  let liked: boolean;
  try {
    await CommentLike.create({ comment: comment._id, user: viewer.id });
    liked = true;
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    await CommentLike.deleteOne({ comment: comment._id, user: viewer.id });
    liked = false;
  }
  const updated = (await PostComment.findByIdAndUpdate(comment._id, { $inc: { likeCount: liked ? 1 : -1 } }, { returnDocument: "after", projection: { likeCount: 1 } }).lean()) as { likeCount: number } | null;
  const event = { user: comment.author, actor: viewer.id, type: "like_comment" as const, post: comment.post, comment: comment._id };
  if (liked) await notify(event);
  else await unnotify(event);
  return NextResponse.json({ liked, likeCount: Math.max(0, updated?.likeCount ?? 0) });
}
