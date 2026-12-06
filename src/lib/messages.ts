import { Types } from "mongoose";
import { BOT_EMAIL, toPublicUser, type PublicUser } from "@/lib/social";
import { Follow } from "@/models/Follow";
import { User } from "@/models/User";
import { Conversation } from "@/models/Conversation";

// Private messages: only two people who follow each other can chat.

export type PublicMessage = { id: string; text: string; mine: boolean; createdAt: string };

export type ConversationSummary = {
  id: string;
  user: PublicUser;
  lastMessage: { text: string; mine: boolean; at: string } | null;
  unread: boolean;
};

export const pairKey = (a: string, b: string) => [a, b].sort().join("_");

type UserRow = { _id: Types.ObjectId; name: string; image?: string; bio?: string; email: string };

// The people `viewerId` and the given users follow back and forth, as a set of their ids.
export async function mutualsAmong(viewerId: string, ids?: string[]): Promise<Set<string>> {
  const me = new Types.ObjectId(viewerId);
  const scope = ids ? { $in: ids.map((id) => new Types.ObjectId(id)) } : undefined;
  const [iFollow, followMe] = await Promise.all([
    Follow.find({ follower: me, ...(scope ? { following: scope } : {}) }).select("following").lean() as unknown as Promise<{ following: Types.ObjectId }[]>,
    Follow.find({ following: me, ...(scope ? { follower: scope } : {}) }).select("follower").lean() as unknown as Promise<{ follower: Types.ObjectId }[]>,
  ]);
  const back = new Set(followMe.map((f) => String(f.follower)));
  return new Set(iFollow.map((f) => String(f.following)).filter((id) => back.has(id)));
}

export async function canMessage(viewerId: string, otherId: string) {
  if (viewerId === otherId) return false;
  return (await mutualsAmong(viewerId, [otherId])).has(otherId);
}

// Real people only: Reblet's own, AI and demo accounts can't be messaged.
export async function messageableUsers(ids: string[]): Promise<Map<string, PublicUser>> {
  if (!ids.length) return new Map();
  const users = (await User.find({ _id: { $in: ids } }).select("name image bio email").lean()) as unknown as UserRow[];
  return new Map(users.filter((u) => !BOT_EMAIL.test(u.email)).map((u) => [String(u._id), toPublicUser(u)]));
}

// Unread chats: the other person wrote last, after the viewer last opened the chat.
export function unreadFilter(viewerId: string) {
  const me = new Types.ObjectId(viewerId);
  return {
    participants: me,
    "lastMessage.sender": { $exists: true, $ne: me },
    $or: [{ [`lastRead.${viewerId}`]: { $exists: false } }, { $expr: { $lt: [`$lastRead.${viewerId}`, "$lastMessage.at"] } }],
  };
}

export async function unreadCount(viewerId: string) {
  return Conversation.countDocuments(unreadFilter(viewerId));
}
