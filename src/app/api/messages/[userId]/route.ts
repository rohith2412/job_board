import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { Types, isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { canMessage, messageableUsers, pairKey, type PublicMessage } from "@/lib/messages";
import { Conversation } from "@/models/Conversation";
import { Message, MESSAGE_TEXT_MAX } from "@/models/Message";

const noStore = { headers: { "Cache-Control": "no-store" } };
const PAGE = 50;
const NOT_MUTUAL = "You can message each other once you both follow each other.";

type Row = { _id: Types.ObjectId; sender: Types.ObjectId; text: string; createdAt: Date };

const serialize = (rows: Row[], me: string): PublicMessage[] =>
  rows.map((m) => ({ id: String(m._id), text: m.text, mine: String(m.sender) === me, createdAt: m.createdAt.toISOString() }));

// The chat with one person: the newest messages (or ?after=<id> for new ones, ?before=<id> for older ones),
// who they are, and whether you can send them messages. Opening the chat marks it read.
export async function GET(req: NextRequest, ctx: RouteContext<"/api/messages/[userId]">) {
  await connection();
  const { userId } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your messages" }, { status: 401 });
  if (!isValidObjectId(userId) || userId === viewer.id) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  await connectDB();
  const user = (await messageableUsers([userId])).get(userId);
  if (!user) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

  const params = req.nextUrl.searchParams;
  const after = params.get("after");
  const before = params.get("before");
  const [allowed, convo] = await Promise.all([
    canMessage(viewer.id, userId),
    Conversation.findOne({ pair: pairKey(viewer.id, userId) }).select("_id").lean() as unknown as Promise<{ _id: Types.ObjectId } | null>,
  ]);

  let messages: PublicMessage[] = [];
  let more = false;
  if (convo) {
    const idFilter = after && isValidObjectId(after) ? { _id: { $gt: new Types.ObjectId(after) } } : before && isValidObjectId(before) ? { _id: { $lt: new Types.ObjectId(before) } } : {};
    const rows = (await Message.find({ conversation: convo._id, ...idFilter })
      .sort({ _id: after ? 1 : -1 })
      .limit(PAGE + 1)
      .lean()) as unknown as Row[];
    more = !after && rows.length > PAGE;
    const page = rows.slice(0, PAGE);
    messages = serialize(after ? page : page.reverse(), viewer.id);
    await Conversation.updateOne({ _id: convo._id }, { $set: { [`lastRead.${viewer.id}`]: new Date() } });
  }
  return NextResponse.json({ user, canMessage: allowed, messages, more, notice: allowed ? null : NOT_MUTUAL }, noStore);
}

// Sends a message. Only works when both people follow each other.
export async function POST(req: NextRequest, ctx: RouteContext<"/api/messages/[userId]">) {
  await connection();
  const { userId } = await ctx.params;
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to send messages" }, { status: 401 });
  if (!isValidObjectId(userId) || userId === viewer.id) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  const { text } = await req.json().catch(() => ({}));
  const clean = String(text ?? "").replace(/\s+$/, "").replace(/^\s*\n/, "");
  if (!clean.trim()) return NextResponse.json({ error: "Write a message first" }, { status: 400 });
  if (clean.length > MESSAGE_TEXT_MAX) return NextResponse.json({ error: `Messages can be up to ${MESSAGE_TEXT_MAX} characters` }, { status: 400 });

  await connectDB();
  if (!(await messageableUsers([userId])).has(userId)) return NextResponse.json({ error: "Chat not found" }, { status: 404 });
  if (!(await canMessage(viewer.id, userId))) return NextResponse.json({ error: NOT_MUTUAL }, { status: 403 });

  const recent = await Message.countDocuments({ sender: viewer.id, createdAt: { $gte: new Date(Date.now() - 60_000) } });
  if (recent >= 30) return NextResponse.json({ error: "You're sending messages too fast. Try again in a minute." }, { status: 429 });

  const me = new Types.ObjectId(viewer.id);
  const them = new Types.ObjectId(userId);
  const convo = (await Conversation.findOneAndUpdate(
    { pair: pairKey(viewer.id, userId) },
    { $setOnInsert: { participants: [me, them] } },
    { upsert: true, new: true, projection: { _id: 1 } }
  ).lean()) as unknown as { _id: Types.ObjectId };
  const msg = (await Message.create({ conversation: convo._id, sender: me, text: clean })).toObject() as Row;
  await Conversation.updateOne(
    { _id: convo._id },
    { $set: { lastMessage: { text: clean.slice(0, 200), sender: me, at: msg.createdAt }, [`lastRead.${viewer.id}`]: msg.createdAt } }
  );
  return NextResponse.json({ message: serialize([msg], viewer.id)[0] }, noStore);
}
