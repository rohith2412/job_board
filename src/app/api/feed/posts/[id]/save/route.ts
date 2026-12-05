import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { findPost, getViewer } from "@/lib/social";
import { Bookmark } from "@/models/Bookmark";

// Toggles whether the viewer has saved this post.
export async function POST(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]/save">) {
  await connection();
  const { id } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to save posts" }, { status: 401 });
  const post = await findPost(id);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  try {
    await Bookmark.create({ post: post._id, user: viewer.id });
    return NextResponse.json({ saved: true });
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    await Bookmark.deleteOne({ post: post._id, user: viewer.id });
    return NextResponse.json({ saved: false });
  }
}
