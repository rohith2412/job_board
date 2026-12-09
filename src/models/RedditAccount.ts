import mongoose, { Schema, models } from "mongoose";
import type { SubRequirement } from "@/lib/reddit-links";

// The admin's Reddit account stats (typed in by hand, no Reddit login) and what each subreddit is known to
// require. One document, key "main".
export interface IRedditAccount {
  key: "main";
  commentKarma?: number;
  // Worked out from the account age the admin types in, so the age keeps counting up on its own.
  accountCreatedAt?: Date;
  statsUpdatedAt?: Date;
  requirements: (SubRequirement & { updatedAt?: Date })[];
}

const RequirementSchema = new Schema(
  {
    subreddit: { type: String, required: true },
    minCommentKarma: { type: Number },
    minAccountDays: { type: Number },
    askModsFirst: { type: Boolean },
    noPromotion: { type: Boolean },
    postedOk: { type: Boolean },
    note: { type: String },
    updatedAt: { type: Date },
  },
  { _id: false }
);

const RedditAccountSchema = new Schema<IRedditAccount>({
  key: { type: String, enum: ["main"], required: true, unique: true },
  commentKarma: { type: Number },
  accountCreatedAt: { type: Date },
  statsUpdatedAt: { type: Date },
  requirements: { type: [RequirementSchema], default: [] },
});

export const RedditAccount = models.RedditAccount || mongoose.model<IRedditAccount>("RedditAccount", RedditAccountSchema);
