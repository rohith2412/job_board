import type { Types } from "mongoose";
import { toPublicUser, type PublicUser } from "@/lib/social";
import { User } from "@/models/User";
import { CommentLike } from "@/models/CommentLike";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

// Comments as the API and the post page send them to the browser.
export type PublicComment = {
  id: string;
  parentId: string | null;
  author: PublicUser;
  text: string;
  likeCount: number;
  likedByMe: boolean;
  createdAt: string;
  canDelete: boolean;
  mine: boolean;
};

export type CommentDoc = { _id: Types.ObjectId; author: Types.ObjectId; parent?: Types.ObjectId; text: string; likeCount?: number; createdAt: Date };

// `moderator` is true when the viewer runs the community the post is in, so they can remove any comment. It may
// still be loading: the comments' authors and likes are looked up meanwhile.
export async function serializeComments(
  comments: CommentDoc[],
  viewerId: string | null,
  isAdmin: boolean,
  moderator: boolean | Promise<boolean> = false
): Promise<PublicComment[]> {
  if (!comments.length) {
    Promise.resolve(moderator).catch(() => {}); // not needed, but a failed lookup mustn't go unhandled
    return [];
  }
  const [authors, showAi, likes, canModerate] = await Promise.all([
    User.find({ _id: { $in: comments.map((c) => c.author) } }).select("name image bio email").lean() as unknown as Promise<
      { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string }[]
    >,
    getShowAiContent(),
    viewerId
      ? (CommentLike.find({ user: viewerId, comment: { $in: comments.map((c) => c._id) } }).select("comment").lean() as unknown as Promise<{ comment: Types.ObjectId }[]>)
      : Promise.resolve([]),
    moderator,
  ]);
  // Comments from AI accounts are left out while AI content is off.
  const byId = new Map(authors.filter((a) => showAi || !isAiEmailAddress(a.email)).map((a) => [String(a._id), toPublicUser(a)]));
  const liked = new Set(likes.map((l) => String(l.comment)));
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
      canDelete: isAdmin || canModerate || viewerId === String(c.author),
      mine: viewerId === String(c.author),
    }));
}

