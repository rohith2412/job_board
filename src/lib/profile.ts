import { Types, isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { BOT_EMAIL, toPublicUser, type PublicUser } from "@/lib/social";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";
import { normalizeLink } from "@/lib/profile-link";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { Follow } from "@/models/Follow";

export type PublicProfile = {
  user: PublicUser & { joinedAt: string; link: string; location: string };
  counts: { posts: number; photos: number; followers: number; following: number };
  followedByMe: boolean;
  followsMe: boolean;
  mutuals: { count: number; people: PublicUser[] };
  isMe: boolean;
};

// A public profile as `viewer` sees it: name, photo, bio, counts, and whether they follow each other.
// `bot` is true for Reblet's own and demo accounts. Null when there is no such (visible) profile.
export async function loadProfile(id: string, viewer: { id: string } | null): Promise<{ profile: PublicProfile; bot: boolean } | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const user = (await User.findById(id).select("name image bio link location email createdAt").lean()) as
    | { _id: Types.ObjectId; name: string; image?: string; bio?: string; link?: string; location?: string; email: string; createdAt: Date }
    | null;
  if (!user) return null;
  if (isAiEmailAddress(user.email) && !(await getShowAiContent())) return null;
  const other = viewer && viewer.id !== id ? viewer : null;
  const [posts, photos, followers, following, followedByMe, followsMe, mutualRows] = await Promise.all([
    Post.countDocuments({ author: id }),
    Post.countDocuments({ author: id, "images.0": { $exists: true } }),
    Follow.countDocuments({ following: id }),
    Follow.countDocuments({ follower: id }),
    other ? Follow.exists({ follower: other.id, following: id }) : Promise.resolve(null),
    other ? Follow.exists({ follower: id, following: other.id }) : Promise.resolve(null),
    // People the viewer follows who also follow this profile ("Followed by …").
    other
      ? Follow.aggregate<{ _id: Types.ObjectId }>([
          { $match: { follower: new Types.ObjectId(other.id) } },
          { $lookup: { from: "follows", let: { who: "$following" }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$follower", "$$who"] }, { $eq: ["$following", new Types.ObjectId(id)] }] } } }], as: "hit" } },
          { $match: { "hit.0": { $exists: true } } },
          { $project: { _id: "$following" } },
          { $limit: 50 },
        ])
      : Promise.resolve([]),
  ]);
  const mutualUsers = mutualRows.length
    ? ((await User.find({ _id: { $in: mutualRows.slice(0, 3).map((m) => m._id) } }).select("name image bio email").lean()) as unknown as {
        _id: Types.ObjectId;
        name: string;
        image?: string;
        bio?: string;
        email: string;
      }[])
    : [];
  return {
    bot: BOT_EMAIL.test(user.email),
    profile: {
      user: {
        ...toPublicUser(user),
        joinedAt: user.createdAt.toISOString(),
        link: normalizeLink(user.link ?? "") ?? "",
        location: user.location ?? "",
      },
      counts: { posts, photos, followers, following },
      followedByMe: Boolean(followedByMe),
      followsMe: Boolean(followsMe),
      mutuals: { count: mutualRows.length, people: mutualUsers.map((u) => toPublicUser(u)) },
      isMe: viewer?.id === id,
    },
  };
}
