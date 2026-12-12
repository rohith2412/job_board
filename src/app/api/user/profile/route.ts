import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { resolveImage } from "@/lib/avatars";
import { normalizeLink } from "@/lib/profile-link";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const user = await User.findOne({ email: session.user.email }).lean();
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({
    name: (user as any).name,
    image: resolveImage((user as any).image),
    bio: (user as { bio?: string }).bio ?? "",
    link: (user as { link?: string }).link ?? "",
    location: (user as { location?: string }).location ?? "",
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, image, bio, link, location } = await req.json();

  await connectDB();
  const current = (await User.findOne({ email: session.user.email }).select("image").lean()) as { image?: string } | null;

  const update: Record<string, string | boolean> = {};
  if (typeof name === "string" && name.trim()) {
    update.name = name.trim().slice(0, 100);
  }
  if (typeof image === "string" && image !== resolveImage(current?.image)) {
    // A profile picture is either a photo uploaded to our own storage or nothing (the gray silhouette).
    const uploaded = image.startsWith(`${process.env.CLOUDFLARE_R2_PUBLIC_URL}/avatars/`);
    if (image && !uploaded) return NextResponse.json({ error: "Upload a photo" }, { status: 400 });
    update.image = image;
    // Only uploads (or nothing) get here, so an image means a photo of their own.
    update.realPhoto = Boolean(image);
  }
  if (typeof bio === "string") {
    const clean = bio.replace(/\s+/g, " ").trim();
    if (clean.length > 160) return NextResponse.json({ error: "Keep your bio under 160 characters" }, { status: 400 });
    update.bio = clean;
  }

  if (typeof link === "string") {
    const clean = normalizeLink(link);
    if (clean === null) return NextResponse.json({ error: "That link doesn't look right. Try something like yoursite.com" }, { status: 400 });
    update.link = clean;
  }
  if (typeof location === "string") {
    const clean = location.replace(/\s+/g, " ").trim();
    if (clean.length > 60) return NextResponse.json({ error: "Keep your location under 60 characters" }, { status: 400 });
    update.location = clean;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  await User.findOneAndUpdate(
    { email: session.user.email },
    { $set: update },
  );

  return NextResponse.json({ success: true, ...update });
}
