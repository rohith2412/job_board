import { resolveImage } from "@/lib/avatars";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { botKind } from "@/lib/social";

const ADMIN_EMAIL = "rohithra75@gmail.com";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const users = await User.find({}).sort({ createdAt: -1 }).lean();

  const sanitized = users.map((u) => ({
    bot: botKind(u.email),
    email: u.email,
    name: u.name,
    image: resolveImage(u.image),
    region: u.region,
    lastLoginCity: (u as any).lastLoginCity || "",
    lastLoginCountry: (u as any).lastLoginCountry || "",
    lastLoginRegion: (u as any).lastLoginRegion || "",
    emailConsent: !!(u as any).emailConsent,
    hasPassword: !!u.password,
    createdAt: u.createdAt,
  }));

  // Real people only in "users"; Reblet, AI and demo accounts are listed separately.
  return NextResponse.json({ users: sanitized.filter((u) => !u.bot), bots: sanitized.filter((u) => u.bot) });
}
