import { notFound } from "next/navigation";
import { getPostPage, postCardPhoto } from "@/lib/post-seo";
import { postCardImage } from "@/lib/post-card-image";
//
// The link-preview picture for every post (see the post page's metadata). It lives under
// /feed rather than /api so X and others may fetch it: robots.txt keeps crawlers out of /api.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const page = await getPostPage(id);
  if (!page) notFound();
  return postCardImage(page.post, postCardPhoto(page.post));
}
