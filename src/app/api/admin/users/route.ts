import { resolveImage } from "@/lib/avatars";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { botKind } from "@/lib/social";
import type { SignupSource } from "@/lib/signup-source";
import { Post } from "@/models/Post";
import { PostComment } from "@/models/PostComment";
import { PostLike } from "@/models/PostLike";
import { Follow } from "@/models/Follow";
import { Bookmark } from "@/models/Bookmark";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// The community feed's first release. Anyone who joined before it came for the jobs.
const FEED_LAUNCH = new Date("2026-12-05T02:45:11Z");

// Everyone who has done something on the feed: posted, commented, liked, followed or saved a post.
async function feedMembers() {
  const lists = await Promise.all([
    Post.distinct("author"),
    PostComment.distinct("author"),
    PostLike.distinct("user"),
    Follow.distinct("follower"),
    Bookmark.distinct("user"),
  ]);
  return new Set(lists.flat().map(String));
}

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const [users, onFeed] = await Promise.all([User.find({}).sort({ createdAt: -1 }).lean(), feedMembers()]);

  // Accounts made since sign-ups started recording their source carry it. For older ones it is estimated:
  // joined before the feed existed means jobs; otherwise feed if they have used the feed, else jobs.
  const sourceOf = (u: { _id: unknown; createdAt: Date; signupSource?: string }): { signupSource: SignupSource; signupSourceEstimated: boolean } => {
    if (u.signupSource === "feed" || u.signupSource === "jobs") return { signupSource: u.signupSource, signupSourceEstimated: false };
    const feed = new Date(u.createdAt) >= FEED_LAUNCH && onFeed.has(String(u._id));
    return { signupSource: feed ? "feed" : "jobs", signupSourceEstimated: true };
  };

  const sanitized = users.map((u) => ({
    bot: botKind(u.email),
    email: u.email,
    name: u.name,
    image: resolveImage(u.image),
    region: u.region,
    lastLoginCity: (u as any).lastLoginCity || "",
    lastLoginCountry: (u as any).lastLoginCountry || "",
    lastLoginRegion: (u as any).lastLoginRegion || "",
    emailConsent: !!(u as any).emailConsent,
    postEmailsOff: !!(u as { postEmailsOff?: boolean }).postEmailsOff,
    hasPassword: !!u.password,
    createdAt: u.createdAt,
    ...sourceOf(u),
  }));

  // Real people only in "users"; Reblet, AI and demo accounts are listed separately.
  return NextResponse.json({ users: sanitized.filter((u) => !u.bot), bots: sanitized.filter((u) => u.bot) });
}
