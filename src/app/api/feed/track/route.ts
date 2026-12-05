import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { createHash } from "node:crypto";
import { BOT_EMAIL, getViewer } from "@/lib/social";
import { usingDemoDatabase } from "@/lib/demo-db";
import { Post } from "@/models/Post";
import { User } from "@/models/User";
import { FeedStat } from "@/models/FeedStat";
import { FeedSeen } from "@/models/FeedSeen";

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|python|curl|wget|httpclient|axios|node-fetch|phantom|selenium|puppeteer|playwright/i;
const MAX_IMPRESSIONS = 50;

const ids = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && isValidObjectId(x)))] : []);
const id = (v: unknown): string | null => (typeof v === "string" && isValidObjectId(v) ? v : null);

// Records what people see in the feed, for the creator analytics:
//   { impressions: [postId…] } posts that were on screen, { view: postId } a post opened,
//   { profile: userId } a profile opened.
// Only real people count:
//   - crawlers, scripts and automated browsers are ignored (user agent here; the browser side also waits
//     for a real scroll, tap or key press and skips automated browsers),
//   - Reblet's own, AI and demo accounts don't count, and nobody counts on their own posts or profile,
//   - each person counts once per post (or profile) per day, however often they reload.
// A local dev server pointed at the live database records nothing, so testing doesn't change real numbers.
export async function POST(req: NextRequest) {
  await connection();
  const done = new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT_UA.test(ua)) return done;
  if (process.env.NODE_ENV === "development" && !usingDemoDatabase()) return done;

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const seen = ids(body.impressions).slice(0, MAX_IMPRESSIONS);
  const view = id(body.view);
  const profile = id(body.profile);
  if (!seen.length && !view && !profile) return done;

  const viewer = await getViewer();
  if (viewer && BOT_EMAIL.test(viewer.email)) return done;
  await connectDB();
  const day = new Date().toISOString().slice(0, 10);

  const postIds = [...new Set([...seen, ...(view ? [view] : [])])];
  const posts = postIds.length
    ? ((await Post.find({ _id: { $in: postIds } }).select("author").lean()) as unknown as { _id: Types.ObjectId; author: Types.ObjectId }[])
    : [];
  const authorOf = new Map(posts.map((p) => [String(p._id), p.author]));

  // Signed-in people are told apart by account, everyone else by a hash of their IP and browser.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  const who = viewer ? `u:${viewer.id}` : `a:${ip}|${ua}`;
  const key = (what: string) => createHash("sha256").update(`${who}|${what}|${day}`).digest("base64url");

  type Hit = { kind: "post" | "profile"; target: string; owner: Types.ObjectId; field: "impressions" | "views" };
  const hits: Hit[] = [];
  for (const postId of seen) {
    const author = authorOf.get(postId);
    if (author && String(author) !== viewer?.id) hits.push({ kind: "post", target: postId, owner: author, field: "impressions" });
  }
  if (view) {
    const author = authorOf.get(view);
    if (author && String(author) !== viewer?.id) hits.push({ kind: "post", target: view, owner: author, field: "views" });
  }
  if (profile && profile !== viewer?.id) {
    const owner = (await User.findById(profile).select("_id").lean()) as { _id: Types.ObjectId } | null;
    if (owner) hits.push({ kind: "profile", target: profile, owner: owner._id, field: "views" });
  }
  if (!hits.length) return done;

  // Keep only the hits this person hasn't already been counted for today.
  const marks = await FeedSeen.bulkWrite(
    hits.map((h) => ({
      updateOne: { filter: { _id: key(`${h.kind}:${h.field}:${h.target}`) }, update: { $setOnInsert: { createdAt: new Date() } }, upsert: true },
    })),
    { ordered: false }
  );
  const fresh = hits.filter((_, i) => i in marks.upsertedIds);

  const ops = fresh.map((h) => ({
    updateOne: {
      filter: { kind: h.kind, target: h.target, day },
      update: { $inc: { [h.field]: 1 }, $setOnInsert: { owner: h.owner } },
      upsert: true,
    },
  }));
  if (ops.length) await FeedStat.bulkWrite(ops, { ordered: false });
  return done;
}
