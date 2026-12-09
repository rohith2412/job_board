import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { RedditAccount } from "@/models/RedditAccount";
import { loadRedditAccount } from "@/lib/reddit-drafts";
import { SUBREDDIT_NAME, parseBotMessage, type SubRequirement } from "@/lib/reddit-links";

const ADMIN_EMAIL = "rohithra75@gmail.com";

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user?.email === ADMIN_EMAIL;
}

const whole = (n: unknown, max: number) => (typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max ? n : undefined);

// The admin's stats and every known requirement.
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await loadRedditAccount());
}

// Save the stats the admin typed in: comment karma and account age in months.
export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { commentKarma?: unknown; accountAgeMonths?: unknown };
  const commentKarma = whole(body.commentKarma, 10_000_000);
  const months = whole(body.accountAgeMonths, 300);
  if (commentKarma === undefined || months === undefined) return NextResponse.json({ error: "Enter your comment karma and account age as whole numbers" }, { status: 400 });
  await connectDB();
  await RedditAccount.updateOne(
    { key: "main" },
    { $set: { commentKarma, accountCreatedAt: new Date(Date.now() - months * 30 * 86_400_000), statsUpdatedAt: new Date() } },
    { upsert: true }
  );
  return NextResponse.json(await loadRedditAccount());
}

// Save what a subreddit requires. With "message" (a bot's removal message) the limits are read from it; when it
// names none, the subreddit is marked "ask the mods first".
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as Partial<SubRequirement> & { message?: unknown };
  const subreddit = String(body.subreddit ?? "").replace(/^\/?r\//i, "").trim();
  if (!SUBREDDIT_NAME.test(subreddit)) return NextResponse.json({ error: "Enter a subreddit name" }, { status: 400 });

  let requirement: SubRequirement;
  if (typeof body.message === "string" && body.message.trim()) {
    const message = body.message.trim().slice(0, 1000);
    const found = parseBotMessage(message);
    const limits = found.minCommentKarma !== undefined || found.minAccountDays !== undefined;
    requirement = { subreddit, ...found, askModsFirst: limits ? undefined : true, note: message.slice(0, 500) };
  } else {
    requirement = {
      subreddit,
      minCommentKarma: whole(body.minCommentKarma, 1_000_000) || undefined,
      minAccountDays: whole(body.minAccountDays, 10_000) || undefined,
      askModsFirst: body.askModsFirst === true || undefined,
      noPromotion: body.noPromotion === true || undefined,
      postedOk: body.postedOk === true || undefined,
      note: typeof body.note === "string" ? body.note.slice(0, 500) : undefined,
    };
  }

  await connectDB();
  const { saved } = await loadRedditAccount();
  const others = saved.filter((r) => r.subreddit.toLowerCase() !== subreddit.toLowerCase());
  await RedditAccount.updateOne({ key: "main" }, { $set: { requirements: [...others, { ...requirement, updatedAt: new Date() }] } }, { upsert: true });
  return NextResponse.json(await loadRedditAccount());
}

// Remove a saved requirement (a built-in one comes back if there is one for that subreddit).
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const subreddit = req.nextUrl.searchParams.get("subreddit") ?? "";
  if (!SUBREDDIT_NAME.test(subreddit)) return NextResponse.json({ error: "Enter a subreddit name" }, { status: 400 });
  await connectDB();
  const { saved } = await loadRedditAccount();
  await RedditAccount.updateOne({ key: "main" }, { $set: { requirements: saved.filter((r) => r.subreddit.toLowerCase() !== subreddit.toLowerCase()) } });
  return NextResponse.json(await loadRedditAccount());
}
