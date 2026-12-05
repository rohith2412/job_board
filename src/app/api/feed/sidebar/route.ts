import { NextResponse } from "next/server";
import { connection } from "next/server";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer, toPublicUser } from "@/lib/social";
import { TOPICS } from "@/lib/topics";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { Post } from "@/models/Post";
import { SavedJob } from "@/models/SavedJob";
import { CompanyLogo } from "@/models/CompanyLogo";

// Right-hand column: people to follow, newest roles, and how active each topic is this week.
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
  const whoToFollow = candidates
    .map((c) => byId.get(String(c._id)))
    .filter((p) => p !== undefined)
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

  const counts = await Post.aggregate<{ _id: string; n: number }>([
    { $match: { topic: { $exists: true }, createdAt: { $gte: new Date(Date.now() - 7 * 86_400_000) } } },
    { $group: { _id: "$topic", n: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((c) => [c._id, c.n]));

  return NextResponse.json(
    {
      whoToFollow,
      jobs: jobs.map((j) => ({ ...j, location: j.location.split(";")[0], logo: logoOf.get(j.company) ?? "" })),
      topics: TOPICS.map((t) => ({ value: t.value, label: t.label, posts: countOf.get(t.value) ?? 0 })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
