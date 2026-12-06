import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { messageableUsers, mutualsAmong, unreadCount, type ConversationSummary } from "@/lib/messages";
import { Conversation } from "@/models/Conversation";

const noStore = { headers: { "Cache-Control": "no-store" } };

type Row = { _id: Types.ObjectId; participants: Types.ObjectId[]; lastMessage?: { text: string; sender: Types.ObjectId; at: Date }; lastRead?: Record<string, Date> };

// The viewer's chats, newest first, and the people they follow back and forth (who they can start a chat with).
// ?count=1 returns only how many chats have unread messages (for the badge).
export async function GET(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ unread: 0, conversations: [], contacts: [], signedOut: true }, noStore);
  await connectDB();
  if (req.nextUrl.searchParams.get("count")) return NextResponse.json({ unread: await unreadCount(viewer.id) }, noStore);

  const me = new Types.ObjectId(viewer.id);
  const [rows, mutuals] = await Promise.all([
    Conversation.find({ participants: me, "lastMessage.at": { $exists: true } }).sort({ "lastMessage.at": -1 }).limit(100).lean() as unknown as Promise<Row[]>,
    mutualsAmong(viewer.id),
  ]);
  const otherOf = (r: Row) => String(r.participants.find((p) => !p.equals(me)) ?? me);
  const users = await messageableUsers([...new Set([...rows.map(otherOf), ...mutuals])]);

  const conversations: ConversationSummary[] = rows
    .filter((r) => users.has(otherOf(r)))
    .map((r) => {
      const last = r.lastMessage!;
      const read = r.lastRead?.[viewer.id];
      return {
        id: String(r._id),
        user: users.get(otherOf(r))!,
        lastMessage: { text: last.text, mine: last.sender.equals(me), at: last.at.toISOString() },
        unread: !last.sender.equals(me) && (!read || new Date(read) < last.at),
      };
    });
  const chatting = new Set(conversations.map((c) => c.user.id));
  const contacts = [...mutuals].filter((id) => users.has(id) && !chatting.has(id)).map((id) => users.get(id)!);
  contacts.sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json({ unread: conversations.filter((c) => c.unread).length, conversations, contacts }, noStore);
}
