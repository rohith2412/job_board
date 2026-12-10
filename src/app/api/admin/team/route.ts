import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId, type Types } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { resolveImage } from "@/lib/avatars";
import { normalizeLink } from "@/lib/profile-link";
import { TEAM_EMAIL_DOMAIN } from "@/lib/social";
import { Post } from "@/models/Post";
import { User } from "@/models/User";

const ADMIN_EMAIL = "rohithra75@gmail.com";
const TEAM_EMAIL = new RegExp(`^team-(\\d+)@${TEAM_EMAIL_DOMAIN.replace(/\./g, "\\.")}$`);
const MAX_TEAM = 50;

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.email === ADMIN_EMAIL;
}

type TeamUser = { _id: Types.ObjectId; email: string; name: string; image?: string; bio?: string; location?: string; link?: string; createdAt: Date };

async function listTeam() {
  await connectDB();
  const users = (await User.find({ email: { $regex: TEAM_EMAIL.source } }).lean()) as unknown as TeamUser[];
  const number = (email: string) => Number(TEAM_EMAIL.exec(email)?.[1] ?? 0);
  users.sort((a, b) => number(a.email) - number(b.email));
  const counts = (await Post.aggregate([
    { $match: { author: { $in: users.map((u) => u._id) } } },
    { $group: { _id: "$author", posts: { $sum: 1 }, last: { $max: "$createdAt" } } },
  ])) as { _id: Types.ObjectId; posts: number; last: Date }[];
  const byId = new Map(counts.map((c) => [String(c._id), c]));
  return users.map((u) => ({
    id: String(u._id),
    number: number(u.email),
    name: u.name,
    image: resolveImage(u.image),
    bio: u.bio ?? "",
    location: u.location ?? "",
    link: u.link ?? "",
    posts: byId.get(String(u._id))?.posts ?? 0,
    lastPostAt: byId.get(String(u._id))?.last ?? null,
  }));
}

// Every Team account with its profile and how much it has posted.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ accounts: await listTeam() });
}
//team
// Create Team accounts, numbered after the existing ones. They start with a placeholder name and no photo.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { count?: unknown };
  const count = typeof body.count === "number" && Number.isInteger(body.count) ? body.count : 0;
  if (count < 1 || count > 20) return NextResponse.json({ error: "Create 1 to 20 accounts at a time" }, { status: 400 });
  const existing = await listTeam();
  if (existing.length + count > MAX_TEAM) return NextResponse.json({ error: `Up to ${MAX_TEAM} Team accounts in all` }, { status: 400 });
  const start = existing.reduce((max, a) => Math.max(max, a.number), 0) + 1;
  await User.insertMany(
    Array.from({ length: count }, (_, i) => ({
      email: `team-${start + i}@${TEAM_EMAIL_DOMAIN}`,
      name: `Team member ${start + i}`,
      image: "",
      signupSource: "feed",
    }))
  );
  return NextResponse.json({ accounts: await listTeam() });
}

// Edit a Team account's profile: name, photo (one uploaded to our storage), bio, location and link.
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const id = String(body.id ?? "");
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Missing account" }, { status: 400 });

  const update: Record<string, string> = {};
  if (typeof body.name === "string") {
    const name = body.name.replace(/\s+/g, " ").trim();
    if (!name || name.length > 100) return NextResponse.json({ error: "Name must be 1 to 100 characters" }, { status: 400 });
    update.name = name;
  }
  if (typeof body.image === "string") {
    if (body.image && !body.image.startsWith(`${process.env.CLOUDFLARE_R2_PUBLIC_URL}/avatars/`)) return NextResponse.json({ error: "Upload a photo" }, { status: 400 });
    update.image = body.image;
  }
  if (typeof body.bio === "string") {
    const bio = body.bio.replace(/\s+/g, " ").trim();
    if (bio.length > 160) return NextResponse.json({ error: "Keep the bio under 160 characters" }, { status: 400 });
    update.bio = bio;
  }
  if (typeof body.location === "string") {
    const location = body.location.replace(/\s+/g, " ").trim();
    if (location.length > 60) return NextResponse.json({ error: "Keep the location under 60 characters" }, { status: 400 });
    update.location = location;
  }
  if (typeof body.link === "string") {
    const link = normalizeLink(body.link);
    if (link === null) return NextResponse.json({ error: "That link doesn't look right. Try something like yoursite.com" }, { status: 400 });
    update.link = link;
  }

  await connectDB();
  // Only Team accounts can be edited here, never a real member's.
  const done = await User.updateOne({ _id: id, email: { $regex: TEAM_EMAIL.source } }, { $set: update });
  if (!done.matchedCount) return NextResponse.json({ error: "Team account not found" }, { status: 404 });
  return NextResponse.json({ accounts: await listTeam() });
}
