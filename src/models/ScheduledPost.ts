import mongoose, { Schema, models, type Types } from "mongoose";
import { POST_TEXT_MAX } from "@/models/Post";

// A Team account's post waiting for its time. The hourly cron publishes it then, as an ordinary post with
// the real time it went out; until then nobody but the admin sees it.
export interface IScheduledPost {
  author: Types.ObjectId;
  text: string;
  publishAt: Date;
  status: "scheduled" | "posted" | "failed";
  postId?: Types.ObjectId;
  error?: string;
  createdAt: Date;
}

const ScheduledPostSchema = new Schema<IScheduledPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: POST_TEXT_MAX },
    publishAt: { type: Date, required: true },
    status: { type: String, enum: ["scheduled", "posted", "failed"], default: "scheduled" },
    postId: { type: Schema.Types.ObjectId, ref: "Post" },
    error: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
ScheduledPostSchema.index({ status: 1, publishAt: 1 });

export const ScheduledPost = models.ScheduledPost || mongoose.model<IScheduledPost>("ScheduledPost", ScheduledPostSchema);
