import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { deleteFromR2, r2KeyFromUrl } from "@/lib/r2";
import { findPost, getViewer, serializePosts } from "@/lib/social";
import { Post, POST_TEXT_MAX } from "@/models/Post";
import { classifyTopic } from "@/lib/topics";
import { PostLike } from "@/models/PostLike";
import { PostComment } from "@/models/PostComment";
import { CommentLike } from "@/models/CommentLike";
import { Notification } from "@/models/Notification";
import { hiddenAiAuthors } from "@/lib/ai-content";
import { canModerate } from "@/lib/communities";
import { firstYouTubeVideo } from "@/lib/youtube";
import { Community } from "@/models/Community";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const [post, hidden, viewer] = await Promise.all([findPost(id), hiddenAiAuthors(), getViewer()]);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  if (hidden.some((a) => a.equals(post.author))) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  const [serialized] = await serializePosts([post], viewer);
  if (!serialized) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  return NextResponse.json({ post: serialized }, { headers: { "Cache-Control": "no-store" } });
}

// Authors can change the text of their own posts. Photos stay as they are, and the post is marked as edited
// for everyone. Saving the same text again changes nothing.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  if (String(post.author) !== viewer.id) return NextResponse.json({ error: "Only the author can edit this post" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const text = String(body?.text ?? "").replace(/\r\n/g, "\n").trim();
  if (!text && !post.images.length) return NextResponse.json({ error: "A post needs text or a photo" }, { status: 400 });
  if (text.length > POST_TEXT_MAX) return NextResponse.json({ error: `Posts can be up to ${POST_TEXT_MAX} characters` }, { status: 400 });
  if (post.community && firstYouTubeVideo(text)) {
    return NextResponse.json({ error: "Communities take text and photos only, no videos" }, { status: 415 });
  }

  if (text !== post.text) {
    const topic = post.jobSlug ? post.topic : classifyTopic(text);
    await Post.updateOne(
      { _id: post._id },
      { $set: { text, editedAt: new Date(), ...(topic ? { topic } : {}) }, ...(topic ? {} : { $unset: { topic: 1 } }) }
    );
  }
  const updated = await findPost(id);
  const [serialized] = await serializePosts(updated ? [updated] : [], viewer);
  return NextResponse.json({ post: serialized });
}

// Authors can delete their own posts; the admin can delete any post.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  // The author, the admin, or the creator of the community the post is in.
  if (!viewer.isAdmin && String(post.author) !== viewer.id && !(await canModerate(viewer.id, post.community))) {
    return NextResponse.json({ error: "Not your post" }, { status: 403 });
  }

  const commentIds = await PostComment.distinct("_id", { post: post._id });
  await Promise.all([
    Post.deleteOne({ _id: post._id }),
    PostLike.deleteMany({ post: post._id }),
    PostComment.deleteMany({ post: post._id }),
    CommentLike.deleteMany({ comment: { $in: commentIds } }),
    Notification.deleteMany({ post: post._id }),
    post.community ? Community.updateOne({ _id: post.community, postCount: { $gt: 0 } }, { $inc: { postCount: -1 } }) : null,
  ]);
  for (const image of post.images) {
    const key = r2KeyFromUrl(image.url);
    if (key) await deleteFromR2(key).catch(() => {});
  }
  return NextResponse.json({ ok: true });
}
