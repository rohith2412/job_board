import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { isTeamEmail } from "@/lib/social";
import { POST_TEXT_MAX } from "@/models/Post";
import { ScheduledPost } from "@/models/ScheduledPost";
import { User } from "@/models/User";

const ADMIN_EMAIL = "rohithra75@gmail.com";
const MAX_AHEAD_DAYS = 60;

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.email === ADMIN_EMAIL;
}

async function list() {
  const items = (await ScheduledPost.find({}).sort({ publishAt: 1 }).populate("author", "name").lean()) as unknown as {
    _id: unknown;
    author: { name?: string } | null;
    text: string;
    publishAt: Date;
    status: string;
    postId?: unknown;
    error?: string;
  }[];
  return items.map((s) => ({
    id: String(s._id),
    account: s.author?.name ?? "",
    text: s.text,
    publishAt: s.publishAt,
    status: s.status,
    postId: s.postId ? String(s.postId) : null,
    error: s.error ?? null,
  }));
}

// Every scheduled Team post, soonest first, with what happened to the ones already due.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  return NextResponse.json({ scheduled: await list() });
}

// Schedule a post: { accountId, text, publishAt } with publishAt an ISO time in the future.
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const accountId = String(body.accountId ?? "");
  const text = typeof body.text === "string" ? body.text.replace(/\r\n/g, "\n").trim() : "";
  const publishAt = new Date(String(body.publishAt ?? ""));

  if (!isValidObjectId(accountId)) return NextResponse.json({ error: "Pick an account" }, { status: 400 });
  if (!text || text.length > POST_TEXT_MAX) return NextResponse.json({ error: `Write 1 to ${POST_TEXT_MAX} characters` }, { status: 400 });
  if (Number.isNaN(publishAt.getTime())) return NextResponse.json({ error: "Pick a time" }, { status: 400 });
  if (publishAt.getTime() <= Date.now()) return NextResponse.json({ error: "Pick a time in the future" }, { status: 400 });
  if (publishAt.getTime() > Date.now() + MAX_AHEAD_DAYS * 86_400_000) {
    return NextResponse.json({ error: `Schedule up to ${MAX_AHEAD_DAYS} days ahead` }, { status: 400 });
  }

  await connectDB();
  const account = (await User.findById(accountId).select("email").lean()) as { email: string } | null;
  if (!account || !isTeamEmail(account.email)) return NextResponse.json({ error: "Pick a Team account" }, { status: 400 });

  const created = await ScheduledPost.create({ author: accountId, text, publishAt });
  return NextResponse.json({ id: String(created._id) });
}

// Cancel a post that hasn't gone out yet: ?id=
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!isValidObjectId(id)) return NextResponse.json({ error: "Missing post" }, { status: 400 });
  await connectDB();
  const done = await ScheduledPost.deleteOne({ _id: id, status: "scheduled" });
  if (!done.deletedCount) return NextResponse.json({ error: "Not found, or already posted" }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
