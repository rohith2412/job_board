import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer, toPublicUser } from "@/lib/social";
import { Notification } from "@/models/Notification";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { PostComment } from "@/models/PostComment";
import { getShowAiContent, isAiEmailAddress } from "@/lib/ai-content";

type Row = { _id: Types.ObjectId; actor: Types.ObjectId; type: string; post?: Types.ObjectId; comment?: Types.ObjectId; read: boolean; createdAt: Date };

// The viewer's notifications, newest first. ?count=1 returns only the unread count (for the bell).
export async function GET(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ unread: 0, notifications: [] }, { headers: { "Cache-Control": "no-store" } });
  await connectDB();
  const unread = await Notification.countDocuments({ user: viewer.id, read: false });
  if (req.nextUrl.searchParams.get("count")) return NextResponse.json({ unread }, { headers: { "Cache-Control": "no-store" } });

  const rows = (await Notification.find({ user: viewer.id }).sort({ createdAt: -1 }).limit(60).lean()) as unknown as Row[];
  const [actors, posts, comments] = await Promise.all([
    User.find({ _id: { $in: rows.map((r) => r.actor) } }).select("name image bio email").lean() as unknown as Promise<{ _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string }[]>,
    Post.find({ _id: { $in: rows.map((r) => r.post).filter(Boolean) } }).select("text").lean() as unknown as Promise<{ _id: Types.ObjectId; text: string }[]>,
    PostComment.find({ _id: { $in: rows.map((r) => r.comment).filter(Boolean) } }).select("text").lean() as unknown as Promise<{ _id: Types.ObjectId; text: string }[]>,
  ]);
  // Notifications from AI accounts are left out while AI content is off.
  const showAi = await getShowAiContent();
  const actorOf = new Map(actors.filter((a) => showAi || !isAiEmailAddress(a.email)).map((a) => [String(a._id), toPublicUser(a)]));
  const postOf = new Map(posts.map((p) => [String(p._id), p.text]));
  const commentOf = new Map(comments.map((c) => [String(c._id), c.text]));

  const notifications = rows
    .filter((r) => actorOf.has(String(r.actor)))
    .map((r) => ({
      id: String(r._id),
      type: r.type,
      actor: actorOf.get(String(r.actor))!,
      postId: r.post ? String(r.post) : null,
      postText: r.post ? (postOf.get(String(r.post)) ?? "").slice(0, 120) : "",
      commentText: r.comment ? (commentOf.get(String(r.comment)) ?? "").slice(0, 160) : "",
      read: r.read,
      createdAt: r.createdAt.toISOString(),
    }));
  return NextResponse.json({ unread, notifications }, { headers: { "Cache-Control": "no-store" } });
}

// Marks all of the viewer's notifications as read.
export async function POST() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  await connectDB();
  await Notification.updateMany({ user: viewer.id, read: false }, { $set: { read: true } });
  return NextResponse.json({ unread: 0 });
}
