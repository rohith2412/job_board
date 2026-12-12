import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import sharp from "sharp";
import { getViewer } from "@/lib/social";
import { findCommunityBySlug } from "@/lib/communities";
import { deleteFromR2, r2KeyFromUrl, uploadToR2 } from "@/lib/r2";
import { Community } from "@/models/Community";

const MAX_BYTES = 8 * 1024 * 1024;
// Banners are wide (3:1) and pictures square; both are re-encoded as WebP, which also drops GPS and other metadata.
const SIZES = { banner: { width: 1500, height: 500 }, image: { width: 400, height: 400 } } as const;
type Kind = keyof typeof SIZES;

const isKind = (v: unknown): v is Kind => v === "banner" || v === "image";

// Only the community's creator (its admin) can change its banner or picture.
async function ownerOnly(slug: string) {
  const [community, viewer] = await Promise.all([findCommunityBySlug(slug), getViewer()]);
  if (!viewer) return { error: NextResponse.json({ error: "Sign in first" }, { status: 401 }) };
  if (!community) return { error: NextResponse.json({ error: "Community not found" }, { status: 404 }) };
  if (String(community.owner) !== viewer.id) return { error: NextResponse.json({ error: "Only the community's admin can change this" }, { status: 403 }) };
  return { community };
}

async function removeOld(url: string | undefined) {
  const key = url ? r2KeyFromUrl(url) : null;
  if (key) await deleteFromR2(key).catch(() => {});
}

// Upload a new banner or picture: form fields "kind" (banner | image) and "file".
export async function POST(req: NextRequest, ctx: RouteContext<"/api/communities/[slug]/media">) {
  await connection();
  const { community, error } = await ownerOnly((await ctx.params).slug);
  if (error) return error;
  const form = await req.formData().catch(() => null);
  const kind = form?.get("kind");
  const file = form?.get("file");
  if (!isKind(kind)) return NextResponse.json({ error: "Pick a banner or a picture" }, { status: 400 });
  if (!(file instanceof File) || !file.size) return NextResponse.json({ error: "Choose a photo" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "Photos must be 8 MB or smaller" }, { status: 413 });

  let data: Buffer;
  try {
    data = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50_000_000, failOn: "error" })
      .rotate()
      .resize({ ...SIZES[kind], fit: "cover", withoutEnlargement: false })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return NextResponse.json({ error: "Photos must be JPG, PNG, WebP or HEIC images" }, { status: 415 });
  }
  const url = await uploadToR2(`communities/${community._id}/${kind}-${Date.now()}.webp`, data, "image/webp");
  // Written straight to the collection: a dev server still holding the model from before these fields existed would
  // otherwise drop them without an error.
  await Community.collection.updateOne({ _id: community._id }, { $set: { [kind]: url, updatedAt: new Date() } });
  await removeOld(community[kind]);
  return NextResponse.json({ [kind]: url });
}

// Remove the banner or picture (back to the plain colour): ?kind=banner|image
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/communities/[slug]/media">) {
  await connection();
  const { community, error } = await ownerOnly((await ctx.params).slug);
  if (error) return error;
  const kind = req.nextUrl.searchParams.get("kind");
  if (!isKind(kind)) return NextResponse.json({ error: "Pick a banner or a picture" }, { status: 400 });
  await Community.collection.updateOne({ _id: community._id }, { $set: { [kind]: "", updatedAt: new Date() } });
  await removeOld(community[kind]);
  return NextResponse.json({ [kind]: "" });
}
