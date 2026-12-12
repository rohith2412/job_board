import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, Types, type PipelineStage } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer, PAGE_SIZE, serializePosts } from "@/lib/social";
import { isTopic } from "@/lib/topics";
import { Post } from "@/models/Post";
import { Follow } from "@/models/Follow";
import { Bookmark } from "@/models/Bookmark";
import { hiddenAiAuthors } from "@/lib/ai-content";

type Sort = "hot" | "new" | "top";

// For you ranks posts from people with a real profile picture (see User.realPhoto) this many times higher.
const REAL_PHOTO_BOOST = 2;

// A page of posts.
//   sort:   hot (likes and comments, cooling with age, boosted for authors with a real photo), new,
//           top (most engagement this week)
//   tab:    following | saved   author: one user's posts   topic: a post topic   q: text search
//   community: one community's posts (community posts stay off the home lists)
//   media:  1 = only posts with photos
//   cursor: the page number to load (from nextCursor)
export async function GET(req: NextRequest) {
  await connection();
  const params = req.nextUrl.searchParams;
  const sort: Sort = (["hot", "new", "top"] as const).find((s) => s === params.get("sort")) ?? "new";
  const tab = params.get("tab");
  const author = params.get("author");
  const topic = params.get("topic");
  const q = params.get("q")?.trim().slice(0, 80);
  const community = params.get("community");
  const page = Math.max(0, Number(params.get("cursor")) || 0);
  await connectDB();
  // Who's asking is looked up alongside the posts query; only the Following and Saved tabs need it first.
  const viewerLookup = getViewer();
  viewerLookup.catch(() => {}); // an early return below mustn't leave a failed lookup unhandled
  // AI accounts' posts stay out unless the admin has turned AI content on.
  const hidden = await hiddenAiAuthors();

  const match: Record<string, unknown> = {};
  if (author) {
    if (!isValidObjectId(author)) return NextResponse.json({ posts: [], nextCursor: null });
    // Aggregations don't cast strings to ObjectIds, so ids are converted here.
    match.author = new Types.ObjectId(author);
  } else if (tab === "following" || tab === "saved") {
    const viewer = await viewerLookup;
    if (!viewer) return NextResponse.json({ posts: [], nextCursor: null, signedOut: true });
    if (tab === "following") {
      const follows = (await Follow.find({ follower: viewer.id }).select("following").lean()) as unknown as { following: Types.ObjectId }[];
      match.author = { $in: [new Types.ObjectId(viewer.id), ...follows.map((f) => f.following)] };
    } else {
      const saved = (await Bookmark.find({ user: viewer.id }).sort({ createdAt: -1 }).limit(500).select("post").lean()) as unknown as { post: Types.ObjectId }[];
      match._id = { $in: saved.map((s) => s.post) };
    }
  }
  if (community) {
    if (!isValidObjectId(community)) return NextResponse.json({ posts: [], nextCursor: null });
    match.community = new Types.ObjectId(community);
  } else if (!author && tab !== "saved") {
    // Home, Following, topics and search show the public feed; community posts live in their community.
    match.community = { $exists: false };
  }
  if (isTopic(topic)) match.topic = topic;
  if (params.get("media") === "1") match["images.0"] = { $exists: true };
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // "#fish" finds that exact hashtag, not "#fishing".
    const tag = /^#[A-Za-z][A-Za-z0-9_]*$/.test(q);
    match.text = { $regex: tag ? `(^|[^\\w&/#])${escaped}(?![A-Za-z0-9_])` : escaped, $options: "i" };
  }
  if (hidden.length) match.$and = [{ author: { $nin: hidden } }];
  if (sort === "top") match.createdAt = { $gte: new Date(Date.now() - 7 * 86_400_000) };

  const now = Date.now();
  const pipeline: PipelineStage[] = [{ $match: match }];
  if (sort === "hot") {
    pipeline.push(
      { $lookup: { from: "users", localField: "author", foreignField: "_id", pipeline: [{ $project: { realPhoto: 1 } }], as: "_author" } },
      {
        $addFields: {
          _score: {
            $multiply: [
              {
                $divide: [
                  { $add: [1, "$likeCount", { $multiply: [2, "$commentCount"] }] },
                  { $pow: [{ $add: [2, { $divide: [{ $subtract: [new Date(now), "$createdAt"] }, 3_600_000] }] }, 1.4] },
                ],
              },
              { $cond: [{ $eq: [{ $first: "$_author.realPhoto" }, true] }, REAL_PHOTO_BOOST, 1] },
            ],
          },
        },
      },
      { $sort: { _score: -1, _id: -1 } },
      { $project: { _author: 0 } }
    );
  } else if (sort === "top") {
    pipeline.push({ $addFields: { _score: { $add: ["$likeCount", { $multiply: [2, "$commentCount"] }] } } }, { $sort: { _score: -1, _id: -1 } });
  } else {
    pipeline.push({ $sort: { createdAt: -1, _id: -1 } });
  }
  pipeline.push({ $skip: page * PAGE_SIZE }, { $limit: PAGE_SIZE + 1 });

  const [docs, viewer] = await Promise.all([Post.aggregate(pipeline), viewerLookup]);
  const posts = await serializePosts(docs.slice(0, PAGE_SIZE) as never, viewer);
  return NextResponse.json(
    { posts, nextCursor: docs.length > PAGE_SIZE ? String(page + 1) : null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
