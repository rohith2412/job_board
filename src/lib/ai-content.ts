import mongoose, { Types } from "mongoose";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";

// Whether the AI accounts' posts, comments and profiles show in the feed. Off by default: the admin turns
// it on from the Bots tab. Hidden content is kept, not deleted, and comes back when it's turned on.
const SETTING_ID = "feed-ai-content";
const AI_EMAIL = /@ai\.reblet\.com$/i;
// Nearly every feed request needs this, so it's cached: refreshed every minute (which also picks up new AI
// accounts) and cleared at once when the admin flips the setting.
export const AI_CONTENT_TAG = "ai-content";

function settings() {
  return mongoose.connection.collection<{ _id: string; enabled: boolean; updatedAt: Date }>("settings");
}

export function isAiEmailAddress(email?: string | null) {
  return Boolean(email && AI_EMAIL.test(email));
}

async function aiVisibility(): Promise<{ show: boolean; hidden: string[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag(AI_CONTENT_TAG);
  await connectDB();
  const doc = await settings().findOne({ _id: SETTING_ID });
  const show = doc?.enabled ?? false;
  if (show) return { show, hidden: [] };
  const users = (await User.find({ email: { $regex: AI_EMAIL.source, $options: "i" } }).select("_id").lean()) as unknown as {
    _id: Types.ObjectId;
  }[];
  return { show, hidden: users.map((u) => String(u._id)) };
}

export async function getShowAiContent() {
  return (await aiVisibility()).show;
}

export async function setShowAiContent(enabled: boolean) {
  await connectDB();
  await settings().updateOne({ _id: SETTING_ID }, { $set: { enabled, updatedAt: new Date() } }, { upsert: true });
  revalidateTag(AI_CONTENT_TAG, { expire: 0 });
  return enabled;
}

// The AI accounts whose content is hidden right now: all of them while AI content is off, none while it's on.
export async function hiddenAiAuthors(): Promise<Types.ObjectId[]> {
  return (await aiVisibility()).hidden.map((id) => new Types.ObjectId(id));
}
