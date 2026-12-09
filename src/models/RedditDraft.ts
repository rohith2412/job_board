import mongoose, { Schema, models } from "mongoose";

// A Reddit post written for the admin to review. Nothing posts it automatically: the admin opens Reddit's own
// post form with it filled in, sends it there, then marks it posted (or deletes it).
export interface IRedditDraft {
  subreddit: string;
  title: string;
  body: string;
  // Deleted drafts stay as "dismissed" so a hand-written one isn't added again.
  status: "draft" | "posted" | "dismissed";
  // "seed-0" for the hand-written ones in reddit-drafts.ts, "ai" for ones the AI wrote.
  ref: string;
  // Which text rules it was written under (TEXT_VERSION in reddit-drafts.ts); older waiting drafts get updated.
  textVersion?: number;
  postedAt?: Date;
  createdAt: Date;
}

const RedditDraftSchema = new Schema<IRedditDraft>(
  {
    subreddit: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    status: { type: String, enum: ["draft", "posted", "dismissed"], default: "draft" },
    ref: { type: String, required: true },
    textVersion: { type: Number },
    postedAt: { type: Date },
  },
  { timestamps: true }
);

export const RedditDraft = models.RedditDraft || mongoose.model<IRedditDraft>("RedditDraft", RedditDraftSchema);
