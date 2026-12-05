import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { cursorFilter, encodeCursor, getViewer, PAGE_SIZE, serializePosts } from "@/lib/social";
import { Post } from "@/models/Post";
import { Follow } from "@/models/Follow";

// A page of posts, newest first: everyone ("for-you"), people the viewer follows ("following"), or one author.
export async function GET(req: NextRequest) {
  await connection();
  const params = req.nextUrl.searchParams;
  const tab = params.get("tab") === "following" ? "following" : "for-you";
  const author = params.get("author");
  const viewer = await getViewer();
  await connectDB();

  let scope: Record<string, unknown> = {};
  if (author) {
    if (!isValidObjectId(author)) return NextResponse.json({ posts: [], nextCursor: null });
    scope = { author };
  } else if (tab === "following") {
    if (!viewer) return NextResponse.json({ posts: [], nextCursor: null, signedOut: true });
    const follows = (await Follow.find({ follower: viewer.id }).select("following").lean()) as unknown as { following: unknown }[];
    scope = { author: { $in: [viewer.id, ...follows.map((f) => f.following)] } };
  }

  const docs = await Post.find({ ...scope, ...cursorFilter(params.get("cursor")) })
    .sort({ createdAt: -1, _id: -1 })
    .limit(PAGE_SIZE + 1)
    .lean();
  const page = docs.slice(0, PAGE_SIZE);
  const posts = await serializePosts(page as never, viewer);
  return NextResponse.json(
    { posts, nextCursor: docs.length > PAGE_SIZE ? encodeCursor(page.at(-1) as never) : null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
