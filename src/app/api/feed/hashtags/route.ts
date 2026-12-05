import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { countHashtags } from "@/lib/hashtags";
import { Post } from "@/models/Post";

// Hashtags already used in posts that start with `q` (without the "#"), most used first. Feeds the
// suggestions shown while typing a hashtag.
export async function GET(req: NextRequest) {
  await connection();
  const q = (req.nextUrl.searchParams.get("q") ?? "").replace(/^#/, "").trim();
  if (!/^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(q)) return NextResponse.json({ tags: [] });

  await connectDB();
  const posts = (await Post.find({ text: { $regex: `#${q}`, $options: "i" } })
    .sort({ createdAt: -1 })
    .limit(1000)
    .select("text")
    .lean()) as unknown as { text: string }[];

  return NextResponse.json(
    { tags: countHashtags(posts.map((p) => p.text), q).slice(0, 6) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
