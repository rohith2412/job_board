import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { avatarNumber, avatarToken, resolveImage } from "@/lib/avatars";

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
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, image, bio } = await req.json();

  await connectDB();
  const current = (await User.findOne({ email: session.user.email }).select("image").lean()) as { image?: string } | null;

  const update: Record<string, string> = {};
  if (typeof name === "string" && name.trim()) {
    update.name = name.trim().slice(0, 100);
  }
  if (typeof image === "string" && image !== resolveImage(current?.image)) {
    // Only a built-in avatar (stored as its number) or a photo uploaded to our own storage can become a profile picture.
    const avatar = avatarNumber(image);
    const uploaded = image.startsWith(`${process.env.CLOUDFLARE_R2_PUBLIC_URL}/avatars/`);
    if (avatar === null && !uploaded) {
      return NextResponse.json({ error: "Choose an avatar or upload a photo" }, { status: 400 });
    }
    update.image = avatar !== null ? avatarToken(avatar) : image;
  }
  if (typeof bio === "string") {
    const clean = bio.replace(/\s+/g, " ").trim();
    if (clean.length > 160) return NextResponse.json({ error: "Keep your bio under 160 characters" }, { status: 400 });
    update.bio = clean;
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
