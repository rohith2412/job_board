import { NextResponse } from "next/server";
import { connection } from "next/server";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { BOT_EMAIL, getViewer, toPublicUser } from "@/lib/social";
import { countHashtags, hashtagHref } from "@/lib/hashtags";
import { TOPICS } from "@/lib/topics";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { Post } from "@/models/Post";
import { SavedJob } from "@/models/SavedJob";
import { CompanyLogo } from "@/models/CompanyLogo";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

// Right-hand column: people to follow, newest roles, and what real people are posting about.
export async function GET() {
  await connection();
  const viewer = await getViewer();
  await connectDB();

  const following = viewer
    ? ((await Follow.find({ follower: viewer.id }).select("following").lean()) as unknown as { following: Types.ObjectId }[]).map((f) => String(f.following))
    : [];
  const popular = await Follow.aggregate<{ _id: Types.ObjectId; followers: number }>([
    { $group: { _id: "$following", followers: { $sum: 1 } } },
    { $sort: { followers: -1 } },
    { $limit: 40 },
  ]);
  const candidates = popular.filter((p) => String(p._id) !== viewer?.id && !following.includes(String(p._id))).slice(0, 12);
  const people = (await User.find({ _id: { $in: candidates.map((c) => c._id) } }).select("name image bio email").lean()) as unknown as {
    _id: Types.ObjectId;
    name: string;
    image?: string;
    bio?: string;
    email: string;
  }[];
  const byId = new Map(people.map((p) => [String(p._id), p]));
  const showAi = await getShowAiContent();
  const whoToFollow = candidates
    .map((c) => byId.get(String(c._id)))
    .filter((p) => p !== undefined)
    .filter((p) => showAi || !isAiEmailAddress(p.email))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((p) => toPublicUser(p));

  const jobs = (await SavedJob.find({ featured: true }).sort({ createdAt: -1 }).limit(4).select("slug title company location").lean()) as unknown as {
    slug: string;
    title: string;
    company: string;
    location: string;
  }[];
  const logos = (await CompanyLogo.find({ name: { $in: jobs.map((j) => j.company) } }).select("name logo").lean()) as unknown as { name: string; logo: string }[];
  const logoOf = new Map(logos.map((l) => [l.name, l.logo]));

  // Topics and hashtags come only from real people's posts in the last 30 days: Reblet's own and AI
  // accounts don't count, so the list stays empty until real users post.
  const bots = (await User.find({ email: { $regex: BOT_EMAIL.source, $options: "i" } }).select("_id").lean()) as unknown as { _id: Types.ObjectId }[];
  const recent = (await Post.find({ author: { $nin: bots.map((b) => b._id) }, createdAt: { $gte: new Date(Date.now() - 30 * 86_400_000) } })
    .sort({ createdAt: -1 })
    .limit(2000)
    .select("text topic")
    .lean()) as unknown as { text: string; topic?: string }[];
  const topicCounts = new Map<string, number>();
  for (const p of recent) if (p.topic) topicCounts.set(p.topic, (topicCounts.get(p.topic) ?? 0) + 1);
  const trending = [
    ...TOPICS.filter((t) => topicCounts.has(t.value)).map((t) => ({
      label: t.label,
      href: `/feed?topic=${t.value}`,
      posts: topicCounts.get(t.value)!,
    })),
    ...countHashtags(recent.map((p) => p.text)).map((h) => ({ label: `#${h.tag}`, href: hashtagHref(h.tag), posts: h.posts })),
  ]
    .sort((a, b) => b.posts - a.posts)
    .slice(0, 10);

  return NextResponse.json(
    {
      whoToFollow,
      jobs: jobs.map((j) => ({ ...j, location: j.location.split(";")[0], logo: logoOf.get(j.company) ?? "" })),
      topics: trending,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
