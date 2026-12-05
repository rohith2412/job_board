import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId } from "mongoose";
import { getViewer } from "@/lib/social";
import { User } from "@/models/User";
import { Follow } from "@/models/Follow";
import { notify, unnotify } from "@/lib/notify";

// Toggles following a user and returns the new follower count.
export async function POST(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to follow people" }, { status: 401 });
  const { userId } = await req.json().catch(() => ({}));
  if (!isValidObjectId(userId) || userId === viewer.id) return NextResponse.json({ error: "Can't follow this profile" }, { status: 400 });
  if (!(await User.exists({ _id: userId }))) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  let following: boolean;
  try {
    await Follow.create({ follower: viewer.id, following: userId });
    following = true;
  } catch (err) {
    if ((err as { code?: number }).code !== 11000) throw err;
    await Follow.deleteOne({ follower: viewer.id, following: userId });
    following = false;
  }
  if (following) await notify({ user: userId, actor: viewer.id, type: "follow" });
  else await unnotify({ user: userId, actor: viewer.id, type: "follow" });
  return NextResponse.json({ following, followers: await Follow.countDocuments({ following: userId }) });
}
