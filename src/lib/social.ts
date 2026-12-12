import sharp from "sharp";
import { cache } from "react";
import { getServerSession } from "next-auth";
import { isValidObjectId, type Types } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Post, type PostImage } from "@/models/Post";
import { PostLike } from "@/models/PostLike";
import { SavedJob } from "@/models/SavedJob";
import { CompanyLogo } from "@/models/CompanyLogo";
import { resolveImage } from "@/lib/avatars";
import { FEED_ENABLED } from "@/lib/features";
import { Company } from "@/models/Company";
import { Bookmark } from "@/models/Bookmark";
import { Community } from "@/models/Community";
import { ownedCommunityIds } from "@/lib/communities";

export const ADMIN_EMAIL = "rohithra75@gmail.com";
export const REBLET_ACCOUNT_EMAIL = "team@reblet.com";
export const PAGE_SIZE = 15;

// Accounts that aren't real people: Reblet's own, the AI accounts, and demo sample accounts.
export const BOT_EMAIL = /@(([a-z0-9-]+\.)*reblet\.com|demo\.reblet\.invalid)$/i;
// Accounts the admin runs from the admin panel's Team page. Their posts carry a small "Team" label.
export const TEAM_EMAIL_DOMAIN = "team.reblet.com";
export const isTeamEmail = (email?: string | null) => Boolean(email?.endsWith(`@${TEAM_EMAIL_DOMAIN}`));

export function botKind(email: string): "official" | "ai" | "team" | "demo" | null {
  if (email === REBLET_ACCOUNT_EMAIL) return "official";
  if (email.endsWith("@ai.reblet.com")) return "ai";
  if (isTeamEmail(email)) return "team";
  if (email.endsWith("@demo.reblet.invalid")) return "demo";
  return BOT_EMAIL.test(email) ? "official" : null;
}
export const DAILY_POST_LIMIT = 30;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export type Viewer = { id: string; name: string; image: string; email: string; isAdmin: boolean };

// The signed-in user's database record; feed data is keyed by the user's _id, never their email.
// Cached per request, so a page and its metadata share one lookup.
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return null;
  await connectDB();
  const user = (await User.findOne({ email }).select("name image").lean()) as { _id: Types.ObjectId; name: string; image?: string } | null;
  if (!user) return null;
  return { id: String(user._id), name: user.name, image: resolveImage(user.image), email, isAdmin: email === ADMIN_EMAIL };
});

export type PublicUser = { id: string; name: string; image: string; bio: string; official: boolean; ai: boolean; team: boolean };

export function toPublicUser(u: { _id: Types.ObjectId | string; name?: string; image?: string; bio?: string; email?: string }): PublicUser {
  return {
    id: String(u._id),
    name: u.name || "Reblet member",
    image: resolveImage(u.image, Boolean(u.email && BOT_EMAIL.test(u.email))),
    bio: u.bio ?? "",
    official: u.email === REBLET_ACCOUNT_EMAIL,
    ai: Boolean(u.email?.endsWith("@ai.reblet.com")),
    team: isTeamEmail(u.email),
  };
}

export type PublicPost = {
  id: string;
  author: PublicUser;
  text: string;
  images: PostImage[];
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  topic: string | null;
  createdAt: string;
  editedAt: string | null;
  canDelete: boolean;
  mine: boolean;
  // The community the post was made in, if any; byAdmin when its author runs that community.
  community: { name: string; slug: string; byAdmin: boolean } | null;
  job: { slug: string; title: string; company: string; location: string; salary: string; logo: string } | null;
};

type PostDoc = {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  text: string;
  images: PostImage[];
  jobSlug?: string;
  topic?: string;
  community?: Types.ObjectId;
  likeCount: number;
  commentCount: number;
  editedAt?: Date;
  createdAt: Date;
};

// Joins authors, the viewer's likes and any shared job, in a few queries for the whole page.
export async function serializePosts(posts: PostDoc[], viewer: Viewer | null): Promise<PublicPost[]> {
  if (!posts.length) return [];
  const authorIds = [...new Set(posts.map((p) => String(p.author)))];
  const slugs = [...new Set(posts.map((p) => p.jobSlug).filter((s): s is string => Boolean(s)))];
  const communityIds = [...new Set(posts.map((p) => p.community).filter(Boolean).map(String))];
  const [communities, owned] = await Promise.all([
    communityIds.length
      ? (Community.find({ _id: { $in: communityIds } }).select("name slug owner").lean() as unknown as Promise<
          { _id: Types.ObjectId; name: string; slug: string; owner: Types.ObjectId }[]
        >)
      : Promise.resolve([]),
    ownedCommunityIds(viewer?.id ?? null, communityIds),
  ]);
  const communityOf = new Map(communities.map((c) => [String(c._id), c]));
  const [authors, liked, jobs, saved] = await Promise.all([
    User.find({ _id: { $in: authorIds } }).select("name image bio email").lean() as unknown as Promise<
      { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string }[]
    >,
    viewer
      ? (PostLike.find({ user: viewer.id, post: { $in: posts.map((p) => p._id) } }).select("post").lean() as unknown as Promise<{ post: Types.ObjectId }[]>)
      : Promise.resolve([]),
    slugs.length
      ? (SavedJob.find({ slug: { $in: slugs } }).select("slug title company location salary").lean() as unknown as Promise<
          { slug: string; title: string; company: string; location: string; salary: string }[]
        >)
      : Promise.resolve([]),
    viewer
      ? (Bookmark.find({ user: viewer.id, post: { $in: posts.map((p) => p._id) } }).select("post").lean() as unknown as Promise<{ post: Types.ObjectId }[]>)
      : Promise.resolve([]),
  ]);
  const savedSet = new Set(saved.map((s) => String(s.post)));
  const companies = [...new Set(jobs.map((j) => j.company))];
  const [feedLogos, employerLogos] = companies.length
    ? await Promise.all([
        CompanyLogo.find({ name: { $in: companies } }).select("name logo").lean() as unknown as Promise<{ name: string; logo: string }[]>,
        Company.find({ name: { $in: companies }, logo: { $ne: "" } }).select("name logo").lean() as unknown as Promise<{ name: string; logo: string }[]>,
      ])
    : [[], []];
  const logoOf = new Map([...feedLogos, ...employerLogos].map((c) => [c.name, c.logo]));
  const authorOf = new Map(authors.map((a) => [String(a._id), toPublicUser(a)]));
  const likedSet = new Set(liked.map((l) => String(l.post)));
  const jobOf = new Map(jobs.map((j) => [j.slug, { ...j, salary: j.salary ?? "", logo: logoOf.get(j.company) ?? "" }]));

  return posts
    .filter((p) => authorOf.has(String(p.author)))
    .map((p) => ({
      id: String(p._id),
      author: authorOf.get(String(p.author))!,
      text: p.text,
      images: p.images,
      likeCount: p.likeCount,
      commentCount: p.commentCount,
      likedByMe: likedSet.has(String(p._id)),
      savedByMe: savedSet.has(String(p._id)),
      topic: p.topic ?? null,
      createdAt: p.createdAt.toISOString(),
      editedAt: p.editedAt ? p.editedAt.toISOString() : null,
      // The author, the admin, and the creator of the post's community can remove it.
      canDelete: Boolean(viewer && (viewer.isAdmin || viewer.id === String(p.author) || (p.community && owned.has(String(p.community))))),
      mine: Boolean(viewer && viewer.id === String(p.author)),
      community: (() => {
        const c = p.community ? communityOf.get(String(p.community)) : undefined;
        return c ? { name: c.name, slug: c.slug, byAdmin: String(c.owner) === String(p.author) } : null;
      })(),
      job: p.jobSlug ? jobOf.get(p.jobSlug) ?? null : null,
    }));
}

export function encodeCursor(p: { createdAt: Date; _id: Types.ObjectId }) {
  return `${p.createdAt.toISOString()}_${p._id}`;
}

// Posts strictly older than the cursor, with _id breaking ties between posts created in the same millisecond.
export function cursorFilter(cursor: string | null) {
  if (!cursor) return {};
  const [iso, id] = cursor.split("_");
  const at = new Date(iso);
  if (Number.isNaN(at.getTime()) || !isValidObjectId(id)) return {};
  return { $or: [{ createdAt: { $lt: at } }, { createdAt: at, _id: { $lt: id } }] };
}

export async function findPost(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  return (await Post.findById(id).lean()) as PostDoc | null;
}

// Re-encodes every upload: fixes rotation, drops metadata such as GPS location, caps the size, and saves as WebP.
export async function processPhoto(input: Buffer): Promise<{ data: Buffer; width: number; height: number } | null> {
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000, failOn: "error" });
    const meta = await image.metadata();
    if (!meta.format || !["jpeg", "png", "webp", "heif", "avif", "gif"].includes(meta.format)) return null;
    const { data, info } = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height };
  } catch {
    return null;
  }
}

// Reblet's own feed account. Created on first use; it can't sign in (no password, and Google
// sign-in only links an address its owner controls).
export async function getRebletAccount() {
  await connectDB();
  return (await User.findOneAndUpdate(
    { email: REBLET_ACCOUNT_EMAIL },
    {
      $setOnInsert: {
        email: REBLET_ACCOUNT_EMAIL,
        name: "Reblet",
        image: "https://www.reblet.com/favicon.png",
        bio: "Official page of Reblet.",
      },
    },
    { upsert: true, returnDocument: "after", projection: { _id: 1 } }
  ).lean()) as { _id: Types.ObjectId };
}

// Shares a newly added job in the feed from Reblet's account, once per job.
export async function shareJobInFeed(job: { slug: string; title: string; company: string }) {
  if (!FEED_ENABLED) return;
  await connectDB();
  if (await Post.exists({ jobSlug: job.slug })) return;
  const account = await getRebletAccount();
  await Post.create({ author: account._id, text: `${job.company} is hiring: ${job.title}`, jobSlug: job.slug, images: [] });
}
