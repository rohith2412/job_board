import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { findPost } from "@/lib/social";
import { firstPreviewLink } from "@/lib/links";
import { fetchLinkPreview, type LinkPreview } from "@/lib/link-preview";
import { LinkPreviewCache } from "@/models/LinkPreview";

// The preview for a post's first link. Only links that are in a post get fetched, never one passed in the URL;
// ?u= is there so an edited post's new link isn't served from a cache.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/posts/[id]/link-preview">) {
  await connection();
  const post = await findPost((await ctx.params).id);
  const link = post ? firstPreviewLink(post.text ?? "") : null;
  if (!link) return NextResponse.json({ preview: null }, { status: 404 });

  const cached = (await LinkPreviewCache.findOne({ url: link }).lean()) as { data: LinkPreview | null } | null;
  let preview = cached ? cached.data : undefined;
  if (preview === undefined) {
    preview = await fetchLinkPreview(link);
    await LinkPreviewCache.updateOne({ url: link }, { $set: { data: preview, fetchedAt: new Date() } }, { upsert: true }).catch(() => {});
  }
  return NextResponse.json({ preview }, { headers: { "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } });
}
