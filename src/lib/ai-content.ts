import mongoose, { type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";

// Whether the AI accounts' posts, comments and profiles show in the feed. Off by default: the admin turns
// it on from the Bots tab. Hidden content is kept, not deleted, and comes back when it's turned on.
const SETTING_ID = "feed-ai-content";
const AI_EMAIL = /@ai\.reblet\.com$/i;

function settings() {
  return mongoose.connection.collection<{ _id: string; enabled: boolean; updatedAt: Date }>("settings");
}

export function isAiEmailAddress(email?: string | null) {
  return Boolean(email && AI_EMAIL.test(email));
}

export async function getShowAiContent() {
  await connectDB();
  const doc = await settings().findOne({ _id: SETTING_ID });
  return doc?.enabled ?? false;
}

export async function setShowAiContent(enabled: boolean) {
  await connectDB();
  await settings().updateOne({ _id: SETTING_ID }, { $set: { enabled, updatedAt: new Date() } }, { upsert: true });
  return enabled;
}

// The AI accounts whose content is hidden right now: all of them while AI content is off, none while it's on.
export async function hiddenAiAuthors(): Promise<Types.ObjectId[]> {
  if (await getShowAiContent()) return [];
  const users = (await User.find({ email: { $regex: AI_EMAIL.source, $options: "i" } }).select("_id").lean()) as unknown as {
    _id: Types.ObjectId;
  }[];
  return users.map((u) => u._id);
}
