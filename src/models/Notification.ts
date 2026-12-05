import mongoose, { Schema, models, type Types } from "mongoose";

export const NOTIFICATION_TYPES = ["like_post", "like_comment", "comment", "reply", "follow"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// One row per thing that happened to a user's posts, comments or profile.
export interface INotification {
  user: Types.ObjectId;
  actor: Types.ObjectId;
  type: NotificationType;
  post?: Types.ObjectId;
  comment?: Types.ObjectId;
  read: boolean;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    actor: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    post: { type: Schema.Types.ObjectId, ref: "Post" },
    comment: { type: Schema.Types.ObjectId, ref: "PostComment" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

NotificationSchema.index({ user: 1, createdAt: -1 });
NotificationSchema.index({ user: 1, read: 1 });

export const Notification = models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);
