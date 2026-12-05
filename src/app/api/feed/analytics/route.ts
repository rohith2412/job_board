import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { Types, isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { BOT_EMAIL, getViewer } from "@/lib/social";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { PostLike } from "@/models/PostLike";
import { PostComment } from "@/models/PostComment";
import { Bookmark } from "@/models/Bookmark";
import { Follow } from "@/models/Follow";
import { FeedStat } from "@/models/FeedStat";

const RANGES = [7, 28, 90];
const DAY = 86_400_000;
const METRICS = ["impressions", "views", "profileViews", "likes", "comments", "saves", "followers"] as const;
type Metric = (typeof METRICS)[number];
type Row = Record<Metric, number>;

const key = (d: Date) => d.toISOString().slice(0, 10);
const empty = (): Row => ({ impressions: 0, views: 0, profileViews: 0, likes: 0, comments: 0, saves: 0, followers: 0 });

// The signed-in creator's numbers: impressions and views of their posts, profile views, likes, comments,
// saves and new followers, per day for the chosen range and the range before it, plus a row per post.
// ?post=<id> narrows everything to one of their posts. Reblet's own, AI and demo accounts never count.
export async function GET(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your analytics." }, { status: 401 });
  await connectDB();

  const params = req.nextUrl.searchParams;
  const days = RANGES.includes(Number(params.get("days"))) ? Number(params.get("days")) : 28;
  const me = new Types.ObjectId(viewer.id);
  const postParam = params.get("post");

  const today = new Date(`${key(new Date())}T00:00:00Z`);
  const start = new Date(today.getTime() - (days - 1) * DAY);
  const prevStart = new Date(start.getTime() - days * DAY);
  const dayKeys = Array.from({ length: days }, (_, i) => key(new Date(start.getTime() + i * DAY)));
  const startKey = dayKeys[0];

  type PostDoc = { _id: Types.ObjectId; text: string; images?: { url: string }[]; createdAt: Date; likeCount: number; commentCount: number };
  let posts: PostDoc[];
  if (postParam) {
    if (!isValidObjectId(postParam)) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    const one = (await Post.findOne({ _id: postParam, author: me }).select("text images createdAt likeCount commentCount").lean()) as PostDoc | null;
    if (!one) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    posts = [one];
  } else {
    posts = (await Post.find({ author: me }).sort({ createdAt: -1 }).select("text images createdAt likeCount commentCount").lean()) as unknown as PostDoc[];
  }
  const postIds = posts.map((p) => p._id);

  const bots = ((await User.find({ email: { $regex: BOT_EMAIL.source, $options: "i" } }).select("_id").lean()) as unknown as { _id: Types.ObjectId }[]).map(
    (b) => b._id
  );
  const notCounted = [me, ...bots];
  const byDay = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };

  const [stats, likes, comments, saves, follows, followerTotal, followingTotal, firstStat] = await Promise.all([
    FeedStat.aggregate<{ _id: { day: string; kind: string }; impressions: number; views: number }>([
      { $match: { owner: me, day: { $gte: key(prevStart) }, ...(postParam ? { kind: "post", target: postIds[0] } : {}) } },
      { $group: { _id: { day: "$day", kind: "$kind" }, impressions: { $sum: "$impressions" }, views: { $sum: "$views" } } },
    ]),
    PostLike.aggregate<{ _id: string; n: number }>([
      { $match: { post: { $in: postIds }, user: { $nin: notCounted }, createdAt: { $gte: prevStart } } },
      { $group: { _id: byDay, n: { $sum: 1 } } },
    ]),
    PostComment.aggregate<{ _id: string; n: number }>([
      { $match: { post: { $in: postIds }, author: { $nin: notCounted }, createdAt: { $gte: prevStart } } },
      { $group: { _id: byDay, n: { $sum: 1 } } },
    ]),
    Bookmark.aggregate<{ _id: string; n: number }>([
      { $match: { post: { $in: postIds }, user: { $nin: notCounted }, createdAt: { $gte: prevStart } } },
      { $group: { _id: byDay, n: { $sum: 1 } } },
    ]),
    postParam
      ? Promise.resolve([])
      : Follow.aggregate<{ _id: string; n: number }>([
          { $match: { following: me, follower: { $nin: bots }, createdAt: { $gte: prevStart } } },
          { $group: { _id: byDay, n: { $sum: 1 } } },
        ]),
    Follow.countDocuments({ following: me, follower: { $nin: bots } }),
    Follow.countDocuments({ follower: me }),
    FeedStat.findOne({ owner: me }).sort({ day: 1 }).select("day").lean() as Promise<{ day: string } | null>,
  ]);

  // Every day from the start of the previous range to today, so both ranges can be summed.
  const rows = new Map<string, Row>();
  for (let t = prevStart.getTime(); t <= today.getTime(); t += DAY) rows.set(key(new Date(t)), empty());
  const add = (day: string, metric: Metric, n: number) => {
    const row = rows.get(day);
    if (row) row[metric] += n;
  };
  for (const s of stats) {
    if (s._id.kind === "post") {
      add(s._id.day, "impressions", s.impressions);
      add(s._id.day, "views", s.views);
    } else add(s._id.day, "profileViews", s.views);
  }
  for (const r of likes) add(r._id, "likes", r.n);
  for (const r of comments) add(r._id, "comments", r.n);
  for (const r of saves) add(r._id, "saves", r.n);
  for (const r of follows) add(r._id, "followers", r.n);

  const totals = Object.fromEntries(METRICS.map((m) => [m, { value: 0, previous: 0 }])) as Record<Metric, { value: number; previous: number }>;
  for (const [day, row] of rows) {
    const bucket = day >= startKey ? "value" : "previous";
    for (const m of METRICS) totals[m][bucket] += row[m];
  }
  const series = dayKeys.map((day) => ({ day, ...rows.get(day)! }));

  // A row per post, with all-time numbers (newest 50 posts).
  const listed = posts.slice(0, 50);
  const listedIds = listed.map((p) => p._id);
  const [perPost, savesPerPost] = await Promise.all([
    FeedStat.aggregate<{ _id: Types.ObjectId; impressions: number; views: number }>([
      { $match: { owner: me, kind: "post", target: { $in: listedIds } } },
      { $group: { _id: "$target", impressions: { $sum: "$impressions" }, views: { $sum: "$views" } } },
    ]),
    Bookmark.aggregate<{ _id: Types.ObjectId; n: number }>([
      { $match: { post: { $in: listedIds }, user: { $nin: notCounted } } },
      { $group: { _id: "$post", n: { $sum: 1 } } },
    ]),
  ]);
  const statOf = new Map(perPost.map((p) => [String(p._id), p]));
  const savesOf = new Map(savesPerPost.map((p) => [String(p._id), p.n]));
  const postRows = listed.map((p) => {
    const s = statOf.get(String(p._id));
    const impressions = s?.impressions ?? 0;
    const saved = savesOf.get(String(p._id)) ?? 0;
    const engaged = p.likeCount + p.commentCount + saved;
    return {
      id: String(p._id),
      text: p.text.slice(0, 160),
      image: p.images?.[0]?.url ?? "",
      createdAt: p.createdAt.toISOString(),
      impressions,
      views: s?.views ?? 0,
      likes: p.likeCount,
      comments: p.commentCount,
      saves: saved,
      engagementRate: impressions ? engaged / impressions : null,
    };
  });

  return NextResponse.json(
    {
      days,
      totals,
      series,
      followers: followerTotal,
      following: followingTotal,
      postCount: posts.length,
      postsInRange: posts.filter((p) => p.createdAt >= start).length,
      trackingSince: firstStat?.day ?? null,
      posts: postRows,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
