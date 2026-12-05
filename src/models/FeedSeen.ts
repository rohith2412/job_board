import mongoose, { Schema, models } from "mongoose";

// Who has already been counted for a post or profile today, so refreshing or scripting the same view
// doesn't inflate the creator analytics. The key is a hash (viewer or hashed IP + what they saw + the
// day); no IP is stored. Entries expire after two days.
export interface IFeedSeen {
  _id: string;
  createdAt: Date;
}

const FeedSeenSchema = new Schema<IFeedSeen>({
  _id: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 48 },
});

export const FeedSeen = models.FeedSeen || mongoose.model<IFeedSeen>("FeedSeen", FeedSeenSchema);
