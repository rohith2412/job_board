import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { Community } from "@/models/Community";
import { CommunityMember } from "@/models/CommunityMember";

export type PublicCommunity = {
  id: string;
  name: string;
  slug: string;
  about: string;
  rules: string;
  banner: string;
  image: string;
  memberCount: number;
  postCount: number;
  createdAt: string;
  joined: boolean;
  isOwner: boolean;
};

export type CommunityDoc = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  about?: string;
  rules?: string;
  banner?: string;
  image?: string;
  owner: Types.ObjectId;
  memberCount?: number;
  postCount?: number;
  createdAt: Date;
};

// "Women in Tech!" -> "women-in-tech". Empty when the name has no letters or digits.
export function slugifyCommunity(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function toPublicCommunity(c: CommunityDoc, viewerId: string | null, joined: boolean): PublicCommunity {
  return {
    id: String(c._id),
    name: c.name,
    slug: c.slug,
    about: c.about ?? "",
    rules: c.rules ?? "",
    banner: c.banner ?? "",
    image: c.image ?? "",
    memberCount: c.memberCount ?? 0,
    postCount: c.postCount ?? 0,
    createdAt: c.createdAt.toISOString(),
    joined,
    isOwner: viewerId === String(c.owner),
  };
}

export async function findCommunityBySlug(slug: string) {
  await connectDB();
  return (await Community.findOne({ slug }).lean()) as CommunityDoc | null;
}

export async function findCommunityById(id: unknown) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  return (await Community.findById(id).lean()) as CommunityDoc | null;
}

export async function isCommunityMember(communityId: Types.ObjectId | string, userId: string) {
  return Boolean(await CommunityMember.exists({ community: communityId, user: userId }));
}

// Whether the viewer runs the community this post belongs to (so can remove its posts and comments).
export async function canModerate(viewerId: string | null, communityId: Types.ObjectId | string | undefined | null) {
  if (!viewerId || !communityId) return false;
  return Boolean(await Community.exists({ _id: communityId, owner: viewerId }));
}

// Of these communities, the ones the viewer owns (and so can moderate).
export async function ownedCommunityIds(viewerId: string | null, ids: (Types.ObjectId | string | undefined | null)[]) {
  const wanted = [...new Set(ids.filter(Boolean).map(String))];
  if (!viewerId || !wanted.length) return new Set<string>();
  const owned = (await Community.find({ _id: { $in: wanted }, owner: viewerId }).select("_id").lean()) as unknown as { _id: Types.ObjectId }[];
  return new Set(owned.map((c) => String(c._id)));
}
