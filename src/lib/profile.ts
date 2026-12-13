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

type ProfileUserDoc = { _id: Types.ObjectId; name: string; image?: string; bio?: string; link?: string; location?: string; email: string; createdAt: Date };
type MutualUserDoc = { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string };

// A public profile as `viewer` sees it: name, photo, bio, counts, and whether they follow each other.
// `bot` is true for Reblet's own and demo accounts. Null when there is no such (visible) profile.
// `viewer` may still be loading: everything that doesn't depend on who's looking starts at once, so the whole
// profile costs about one database round trip after the viewer is known.
export async function loadProfile(
  id: string,
  viewer: { id: string } | null | Promise<{ id: string } | null>
): Promise<{ profile: PublicProfile; bot: boolean } | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const oid = new Types.ObjectId(id);
  const viewerLookup = Promise.resolve(viewer);
  // Follows between the viewer and this profile, and the people the viewer follows who also follow it
  // ("Followed by …"), with the first three of those people's names and photos.
  type Relation = [followedByMe: unknown, followsMe: unknown, mutuals: { count: number; people: MutualUserDoc[] }[]];
  const relation = viewerLookup.then(async (v): Promise<Relation> => {
    const other = v && v.id !== id ? v : null;
    if (!other) return [null, null, []];
    return Promise.all([
      Follow.exists({ follower: other.id, following: id }),
      Follow.exists({ follower: id, following: other.id }),
      Follow.aggregate<{ count: number; people: MutualUserDoc[] }>([
        { $match: { follower: new Types.ObjectId(other.id) } },
        { $lookup: { from: "follows", let: { who: "$following" }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$follower", "$$who"] }, { $eq: ["$following", oid] }] } } }], as: "hit" } },
        { $match: { "hit.0": { $exists: true } } },
        { $limit: 50 },
        {
          $facet: {
            count: [{ $count: "n" }],
            people: [
              { $limit: 3 },
              { $lookup: { from: "users", localField: "following", foreignField: "_id", pipeline: [{ $project: { name: 1, image: 1, bio: 1, email: 1 } }], as: "u" } },
              { $unwind: "$u" },
              { $replaceWith: "$u" },
            ],
          },
        },
        { $project: { count: { $ifNull: [{ $first: "$count.n" }, 0] }, people: 1 } },
      ]),
    ]);
  });
  const [user, posts, photos, followers, following, [followedByMe, followsMe, mutualRows], who] = await Promise.all([
    User.findById(id).select("name image bio link location email createdAt").lean() as Promise<ProfileUserDoc | null>,
    Post.countDocuments({ author: id }),
    Post.countDocuments({ author: id, "images.0": { $exists: true } }),
    Follow.countDocuments({ following: id }),
    Follow.countDocuments({ follower: id }),
    relation,
    viewerLookup,
  ]);
  if (!user) return null;
  if (isAiEmailAddress(user.email) && !(await getShowAiContent())) return null;
  const mutuals = mutualRows[0] ?? { count: 0, people: [] };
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
      mutuals: { count: mutuals.count, people: mutuals.people.map((u) => toPublicUser(u)) },
      isMe: who?.id === id,
    },
  };
}
