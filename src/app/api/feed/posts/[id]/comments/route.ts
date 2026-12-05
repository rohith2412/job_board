import { NextRequest, NextResponse, after } from "next/server";
import { connection } from "next/server";
import { replyToMention } from "@/lib/feed-bots";
import { isValidObjectId, type Types } from "mongoose";
import { findPost, getViewer, toPublicUser } from "@/lib/social";
import { Post } from "@/models/Post";
import { PostComment, COMMENT_TEXT_MAX } from "@/models/PostComment";
import { User } from "@/models/User";
import { CommentLike } from "@/models/CommentLike";
import { notify } from "@/lib/notify";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

type CommentDoc = { _id: Types.ObjectId; author: Types.ObjectId; parent?: Types.ObjectId; text: string; likeCount?: number; createdAt: Date };

async function serialize(comments: CommentDoc[], viewerId: string | null, isAdmin: boolean) {
  const authors = (await User.find({ _id: { $in: comments.map((c) => c.author) } }).select("name image bio email").lean()) as unknown as {
    _id: Types.ObjectId;
    name: string;
    image?: string;
    bio?: string;
    email: string;
  }[];
  // Comments from AI accounts are left out while AI content is off.
  const showAi = await getShowAiContent();
  const byId = new Map(authors.filter((a) => showAi || !isAiEmailAddress(a.email)).map((a) => [String(a._id), toPublicUser(a)]));
  const liked = viewerId
    ? new Set(((await CommentLike.find({ user: viewerId, comment: { $in: comments.map((c) => c._id) } }).select("comment").lean()) as unknown as { comment: Types.ObjectId }[]).map((l) => String(l.comment)))
    : new Set<string>();
  return comments
    .filter((c) => byId.has(String(c.author)))
    .map((c) => ({
      id: String(c._id),
      parentId: c.parent ? String(c.parent) : null,
      author: byId.get(String(c.author))!,
      text: c.text,
      likeCount: c.likeCount ?? 0,
      likedByMe: liked.has(String(c._id)),
      createdAt: c.createdAt.toISOString(),
      canDelete: isAdmin || viewerId === String(c.author),
      mine: viewerId === String(c.author),
    }));
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]/comments">) {
  await connection();
  const { id } = await ctx.params;
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  const viewer = await getViewer();
  const comments = (await PostComment.find({ post: post._id }).sort({ createdAt: 1 }).limit(300).lean()) as unknown as CommentDoc[];
  return NextResponse.json(
    { comments: await serialize(comments, viewer?.id ?? null, Boolean(viewer?.isAdmin)) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]/comments">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to comment" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  const { text, parentId } = await req.json().catch(() => ({}));
  const clean = String(text ?? "").trim();
  if (!clean) return NextResponse.json({ error: "Write a comment first" }, { status: 400 });
  if (clean.length > COMMENT_TEXT_MAX) return NextResponse.json({ error: `Comments can be up to ${COMMENT_TEXT_MAX} characters` }, { status: 400 });

  const recent = await PostComment.countDocuments({ author: viewer.id, createdAt: { $gte: new Date(Date.now() - 60_000) } });
  if (recent >= 10) return NextResponse.json({ error: "Slow down a little and try again in a minute" }, { status: 429 });

  // Replies attach to the top-level comment of the thread, on the same post.
  let parent: Types.ObjectId | undefined;
  let repliedTo: Types.ObjectId | undefined;
  if (parentId) {
    const target = (isValidObjectId(parentId)
      ? await PostComment.findOne({ _id: parentId, post: post._id }).select("parent author").lean()
      : null) as { _id: Types.ObjectId; parent?: Types.ObjectId; author: Types.ObjectId } | null;
    if (!target) return NextResponse.json({ error: "That comment no longer exists" }, { status: 404 });
    parent = target.parent ?? target._id;
    repliedTo = target.author;
  }

  const comment = await PostComment.create({ post: post._id, author: viewer.id, text: clean, ...(parent ? { parent } : {}) });
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
  // The person replied to hears about it as a reply; the post's author hears about any comment on their post.
  if (repliedTo) await notify({ user: repliedTo, actor: viewer.id, type: "reply", post: post._id, comment: comment._id });
  if (!repliedTo || String(repliedTo) !== String(post.author)) {
    await notify({ user: post.author, actor: viewer.id, type: "comment", post: post._id, comment: comment._id });
  }
  if (/@assistant\b/i.test(clean)) {
    const thread = parent ?? comment._id;
    after(() => replyToMention(post._id, clean, post.text, thread, viewer.id).catch((err) => console.error("Assistant reply failed:", err)));
  }
  const [serialized] = await serialize([comment.toObject()], viewer.id, viewer.isAdmin);
  return NextResponse.json({ comment: serialized });
}
