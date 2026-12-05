import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { deleteFromR2, r2KeyFromUrl } from "@/lib/r2";
import { findPost, getViewer, serializePosts } from "@/lib/social";
import { Post } from "@/models/Post";
import { PostLike } from "@/models/PostLike";
import { PostComment } from "@/models/PostComment";
import { CommentLike } from "@/models/CommentLike";
import { Notification } from "@/models/Notification";
import { hiddenAiAuthors } from "@/lib/ai-content";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  if ((await hiddenAiAuthors()).some((a) => a.equals(post.author))) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  const [serialized] = await serializePosts([post], await getViewer());
  if (!serialized) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  return NextResponse.json({ post: serialized }, { headers: { "Cache-Control": "no-store" } });
}

// Authors can delete their own posts; the admin can delete any post.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  if (!viewer.isAdmin && String(post.author) !== viewer.id) return NextResponse.json({ error: "Not your post" }, { status: 403 });

  const commentIds = await PostComment.distinct("_id", { post: post._id });
  await Promise.all([
    Post.deleteOne({ _id: post._id }),
    PostLike.deleteMany({ post: post._id }),
    PostComment.deleteMany({ post: post._id }),
    CommentLike.deleteMany({ comment: { $in: commentIds } }),
    Notification.deleteMany({ post: post._id }),
  ]);
  for (const image of post.images) {
    const key = r2KeyFromUrl(image.url);
    if (key) await deleteFromR2(key).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}
