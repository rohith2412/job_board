import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { Post } from "@/models/Post";
import { PostComment } from "@/models/PostComment";
import { CommentLike } from "@/models/CommentLike";
import { Notification } from "@/models/Notification";
import { canModerate } from "@/lib/communities";

// Comment authors can delete their own comments; the admin can delete any, and a community's creator any in it.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/feed/comments/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  await connectDB();
  const comment = (await PostComment.findById(id).lean()) as { _id: Types.ObjectId; post: Types.ObjectId; author: Types.ObjectId } | null;
  if (!comment) return NextResponse.json({ error: "Comment not found" }, { status: 404 });
  if (!viewer.isAdmin && String(comment.author) !== viewer.id) {
    const post = (await Post.findById(comment.post).select("community").lean()) as { community?: Types.ObjectId } | null;
    if (!(await canModerate(viewer.id, post?.community))) return NextResponse.json({ error: "Not your comment" }, { status: 403 });
  }
  // Removing a comment also removes the replies under it.
  const ids = await PostComment.distinct("_id", { $or: [{ _id: comment._id }, { parent: comment._id }] });
  const res = await PostComment.deleteMany({ _id: { $in: ids } });
  await Promise.all([CommentLike.deleteMany({ comment: { $in: ids } }), Notification.deleteMany({ comment: { $in: ids } })]);
  if (res.deletedCount) {
    await Post.updateOne({ _id: comment.post }, { $inc: { commentCount: -res.deletedCount } });
    await Post.updateOne({ _id: comment.post, commentCount: { $lt: 0 } }, { $set: { commentCount: 0 } });
  }
  return NextResponse.json({ ok: true, removed: res.deletedCount });
}
