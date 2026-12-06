import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { LinkedInPost, POST_KINDS } from "@/models/LinkedInPost";
import { LINKEDIN_MAX_CHARS } from "@/lib/linkedin";

// Returns an error message, or null when the requested content/schedule is acceptable.
function validate(content: unknown, status: unknown, scheduledFor: unknown) {
  if (typeof content === "string" && content.length > LINKEDIN_MAX_CHARS) {
    return `Post is ${content.length} characters; LinkedIn allows ${LINKEDIN_MAX_CHARS}`;
  }
  if (status === "scheduled") {
    const when = new Date(String(scheduledFor ?? ""));
    if (!scheduledFor || Number.isNaN(when.getTime())) return "Pick a date and time to schedule";
    if (when.getTime() < Date.now() - 60_000) return "Scheduled time must be in the future";
  }
  if (status !== undefined && !["draft", "scheduled", "posted"].includes(String(status))) {
    return "Invalid status";
  }
  return null;
}

const ADMIN_EMAIL = "rohithra75@gmail.com";

// Only images we host can be attached: the publisher downloads them, so it must never fetch an arbitrary URL.
// Returns the cleaned value, undefined when not given, or false when it isn't allowed.
function readImage(image: unknown): string | null | undefined | false {
  if (image === undefined) return undefined;
  if (image === null || image === "") return null;
  const base = process.env.CLOUDFLARE_R2_PUBLIC_URL;
  if (typeof image !== "string" || !base || !image.startsWith(`${base}/linkedin/`) || image.length > 500) return false;
  return image;
}
const readAlt = (alt: unknown) => (typeof alt === "string" ? alt.slice(0, 300) : undefined);

// LinkedIn's limits: a question up to 140 characters, 2 to 4 options up to 30 each.
function readPoll(poll: unknown) {
  const p = poll as { question?: unknown; options?: unknown };
  if (typeof p?.question !== "string" || !Array.isArray(p.options)) return null;
  const question = p.question.trim().slice(0, 140);
  const options = p.options.filter((o): o is string => typeof o === "string" && o.trim() !== "").map((o) => o.trim().slice(0, 30));
  return question && options.length >= 2 && options.length <= 4 ? { question, options } : null;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  // Every post still to go out (drafts, queue, failed) plus the latest posted ones; a fixed limit on all posts
  // hid older drafts once enough had been posted.
  const [open, posted, postedCount] = await Promise.all([
    LinkedInPost.find({ status: { $ne: "posted" } }).sort({ createdAt: -1 }).limit(300).lean(),
    LinkedInPost.find({ status: "posted" }).sort({ postedAt: -1, createdAt: -1 }).limit(60).lean(),
    LinkedInPost.countDocuments({ status: "posted" }),
  ]);

  return NextResponse.json({
    posts: JSON.parse(JSON.stringify([...open, ...posted])),
    postedCount,
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { content, profile, status, jobSlugs, scheduledFor, kind, ref, image, imageAlt } =
    await req.json();

  if (!content || !profile) {
    return NextResponse.json(
      { error: "Content and profile are required" },
      { status: 400 }
    );
  }
  const invalid = validate(content, status, scheduledFor);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
  const img = readImage(image);
  if (img === false) return NextResponse.json({ error: "That image can't be attached" }, { status: 400 });

  await connectDB();
  const post = await LinkedInPost.create({
    ...(img ? { image: img, imageAlt: readAlt(imageAlt) ?? "" } : {}),
    content,
    profile,
    status: status || "draft",
    jobSlugs: jobSlugs || [],
    ...(POST_KINDS.includes(kind) ? { kind } : {}),
    ...(typeof ref === "string" && ref ? { ref: ref.slice(0, 200) } : {}),
    scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
  });

  return NextResponse.json({
    success: true,
    post: JSON.parse(JSON.stringify(post)),
  });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, content, status, profile, scheduledFor, image, imageAlt, poll } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "Post ID required" }, { status: 400 });
  }
  const invalid = validate(content, status, scheduledFor);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
  const img = readImage(image);
  if (img === false) return NextResponse.json({ error: "That image can't be attached" }, { status: 400 });

  await connectDB();

  const update: Record<string, unknown> = {};
  if (img !== undefined) update.image = img;
  if (imageAlt !== undefined) update.imageAlt = readAlt(imageAlt) ?? "";
  if (content !== undefined) update.content = content;
  if (status !== undefined) update.status = status;
  if (profile !== undefined) update.profile = profile;
  if (scheduledFor !== undefined)
    update.scheduledFor = scheduledFor ? new Date(scheduledFor) : null;
  if (status === "posted") update.postedAt = new Date();
  // Back to a draft, a post leaves its calendar slot, which autopilot can then fill again.
  if (status === "draft") update.slotId = null;
  if (poll !== undefined) {
    const p = readPoll(poll);
    if (!p) return NextResponse.json({ error: "A poll needs a question and 2 to 4 options" }, { status: 400 });
    update.poll = p;
  }
  if (status !== undefined) update.lastError = null;

  const post = await LinkedInPost.findByIdAndUpdate(id, update, { new: true });
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    post: JSON.parse(JSON.stringify(post)),
  });
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "Post ID required" }, { status: 400 });
  }

  await connectDB();
  await LinkedInPost.findByIdAndDelete(id);

  return NextResponse.json({ success: true });
}
