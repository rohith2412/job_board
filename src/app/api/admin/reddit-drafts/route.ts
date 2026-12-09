import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { RedditDraft } from "@/models/RedditDraft";
import { TEXT_VERSION, fillRedditDrafts, loadRedditAccount, refreshWaitingDrafts } from "@/lib/reddit-drafts";
import { RedditAccount } from "@/models/RedditAccount";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// Writing a draft with the AI can take up to a minute.
export const maxDuration = 120;

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.email === ADMIN_EMAIL;
}

// Drafts waiting for review (newest first) and the last few marked posted. ?count=1 returns only the number waiting,
// for the badge on the admin page.
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB();
  const waiting = await RedditDraft.countDocuments({ status: "draft" });
  if (req.nextUrl.searchParams.get("count")) return NextResponse.json({ waiting });
  await refreshWaitingDrafts();
  const [drafts, posted, reddit] = await Promise.all([
    RedditDraft.find({ status: "draft" }).sort({ createdAt: -1 }).lean(),
    RedditDraft.find({ status: "posted" }).sort({ postedAt: -1 }).limit(20).lean(),
    loadRedditAccount(),
  ]);
  return NextResponse.json({ waiting, drafts, posted, ...reddit });
}

// Write a new draft now, without waiting for the hourly run or its limits.
export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await fillRedditDrafts({ manual: true }));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Couldn't write a draft" }, { status: 500 });
  }
}

// Mark a draft posted (or back to draft), save edits, or delete it ("dismissed", so it isn't added again).
export async function PATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { id?: string; status?: string; title?: string; body?: string };
  if (!body.id || !isValidObjectId(body.id)) return NextResponse.json({ error: "Missing draft" }, { status: 400 });
  const set: Record<string, unknown> = {};
  if (body.status !== undefined) {
    if (!["draft", "posted", "dismissed"].includes(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    set.status = body.status;
    set.postedAt = body.status === "posted" ? new Date() : undefined;
  }
  if (typeof body.title === "string") {
    const title = body.title.trim();
    if (!title || title.length > 300) return NextResponse.json({ error: "Title must be 1 to 300 characters" }, { status: 400 });
    set.title = title;
    set.textVersion = TEXT_VERSION;
  }
  if (typeof body.body === "string") {
    if (!body.body.trim() || body.body.length > 40000) return NextResponse.json({ error: "Text is empty or too long" }, { status: 400 });
    set.body = body.body;
    set.textVersion = TEXT_VERSION;
  }
  await connectDB();
  const draft = (await RedditDraft.findByIdAndUpdate(body.id, { $set: set }, { new: true }).lean()) as { subreddit: string } | null;
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  // A post went through, so the account is eligible there: remember it when nothing else is known.
  if (body.status === "posted") {
    const { saved, requirements } = await loadRedditAccount();
    if (!requirements.some((r) => r.subreddit.toLowerCase() === draft.subreddit.toLowerCase())) {
      await RedditAccount.updateOne(
        { key: "main" },
        { $set: { requirements: [...saved, { subreddit: draft.subreddit, postedOk: true, updatedAt: new Date() }] } },
        { upsert: true }
      );
    }
  }
  return NextResponse.json({ draft });
}
