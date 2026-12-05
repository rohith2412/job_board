import mongoose, { Schema, models, type Types } from "mongoose";

// Daily counters for the creator analytics: how often a post was seen in a feed (impressions) or opened
// (views), and how often a profile was opened. One document per post or profile per UTC day.
export interface IFeedStat {
  kind: "post" | "profile";
  target: Types.ObjectId;
  // The user the numbers belong to: the post's author, or the profile's owner.
  owner: Types.ObjectId;
  day: string; // YYYY-MM-DD (UTC)
  impressions: number;
  views: number;
}

const FeedStatSchema = new Schema<IFeedStat>({
  kind: { type: String, enum: ["post", "profile"], required: true },
  target: { type: Schema.Types.ObjectId, required: true },
  owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  impressions: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
});

FeedStatSchema.index({ kind: 1, target: 1, day: 1 }, { unique: true });
FeedStatSchema.index({ owner: 1, day: 1 });

export const FeedStat = models.FeedStat || mongoose.model<IFeedStat>("FeedStat", FeedStatSchema);
