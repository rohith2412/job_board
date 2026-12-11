import { NextResponse } from "next/server";
import { connection } from "next/server";
import { cacheLife } from "next/cache";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { BOT_EMAIL, getViewer, toPublicUser, type PublicUser } from "@/lib/social";
import { countHashtags, hashtagHref } from "@/lib/hashtags";
import { TOPICS } from "@/lib/topics";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { Post } from "@/models/Post";
import { SavedJob } from "@/models/SavedJob";
import { CompanyLogo } from "@/models/CompanyLogo";
import { Company } from "@/models/Company";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

// The parts of the right-hand column that are the same for everyone: the most-followed people, the newest
// featured roles, and what real people are posting about. Cached and refreshed every minute, so the column
// costs one small query per visitor instead of seven.
async function sharedSidebar() {
  "use cache";
  cacheLife("minutes");
  await connectDB();

  const [popular, jobs, bots, showAi] = await Promise.all([
    Follow.aggregate<{ _id: Types.ObjectId; followers: number }>([
      { $group: { _id: "$following", followers: { $sum: 1 } } },
      { $sort: { followers: -1 } },
      { $limit: 40 },
    ]),
    SavedJob.find({ featured: true }).sort({ createdAt: -1 }).limit(4).select("slug title company location").lean() as unknown as Promise<
      { slug: string; title: string; company: string; location: string }[]
    >,
    User.find({ email: { $regex: BOT_EMAIL.source, $options: "i" } }).select("_id").lean() as unknown as Promise<{ _id: Types.ObjectId }[]>,
    getShowAiContent(),
  ]);

  // Topics and hashtags come only from real people's posts in the last 30 days: Reblet's own and AI
  // accounts don't count, so the list stays empty until real users post.
  const [people, logos, employerLogos, recent] = await Promise.all([
    User.find({ _id: { $in: popular.map((c) => c._id) } }).select("name image bio email").lean() as unknown as Promise<
      { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string }[]
    >,
    CompanyLogo.find({ name: { $in: jobs.map((j) => j.company) } }).select("name logo").lean() as unknown as Promise<{ name: string; logo: string }[]>,
    // Logos employers upload for their own company (roles posted on Reblet).
    Company.find({ name: { $in: jobs.map((j) => j.company) }, logo: { $ne: "" } }).select("name logo").lean() as unknown as Promise<{ name: string; logo: string }[]>,
    Post.find({ author: { $nin: bots.map((b) => b._id) }, createdAt: { $gte: new Date(Date.now() - 30 * 86_400_000) } })
      .sort({ createdAt: -1 })
      .limit(2000)
      .select("text topic")
      .lean() as unknown as Promise<{ text: string; topic?: string }[]>,
  ]);

  // Most-followed first.
  const byId = new Map(people.map((p) => [String(p._id), p]));
  const candidates: PublicUser[] = popular
    .map((c) => byId.get(String(c._id)))
    .filter((p) => p !== undefined)
    .filter((p) => showAi || !isAiEmailAddress(p.email))
    .map((p) => toPublicUser(p));

  // An employer's own logo wins over the one saved for feed companies, as on the job pages.
  const logoOf = new Map([...logos, ...employerLogos].map((l) => [l.name, l.logo]));
  const topicCounts = new Map<string, number>();
  for (const p of recent) if (p.topic) topicCounts.set(p.topic, (topicCounts.get(p.topic) ?? 0) + 1);
  const topics = [
    ...TOPICS.filter((t) => topicCounts.has(t.value)).map((t) => ({
      label: t.label,
      href: `/feed/topic/${t.value}`,
      posts: topicCounts.get(t.value)!,
    })),
    ...countHashtags(recent.map((p) => p.text)).map((h) => ({ label: `#${h.tag}`, href: hashtagHref(h.tag), posts: h.posts })),
  ]
    .sort((a, b) => b.posts - a.posts)
    .slice(0, 10);

  return {
    candidates,
    // Plain fields only: cached values can't hold database ids.
    jobs: jobs.map((j) => ({ slug: j.slug, title: j.title, company: j.company, location: j.location.split(";")[0], logo: logoOf.get(j.company) ?? "" })),
    topics,
  };
}

// Right-hand column: people to follow, newest roles, and what real people are posting about.
export async function GET() {
  await connection();
  await connectDB();
  const [viewer, shared] = await Promise.all([getViewer(), sharedSidebar()]);

  // People the viewer already follows (and the viewer) aren't suggested.
  const following = viewer
    ? new Set(((await Follow.find({ follower: viewer.id }).select("following").lean()) as unknown as { following: Types.ObjectId }[]).map((f) => String(f.following)))
    : new Set<string>();
  const whoToFollow = shared.candidates
    .filter((p) => p.id !== viewer?.id && !following.has(p.id))
    .slice(0, 12)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  return NextResponse.json({ whoToFollow, jobs: shared.jobs, topics: shared.topics }, { headers: { "Cache-Control": "no-store" } });
}
