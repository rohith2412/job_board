import mongoose, { Schema, models, type Types } from "mongoose";

export interface IPostLike {
  post: Types.ObjectId;
  user: Types.ObjectId;
  createdAt: Date;
}

const PostLikeSchema = new Schema<IPostLike>(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

PostLikeSchema.index({ post: 1, user: 1 }, { unique: true });
PostLikeSchema.index({ user: 1 });

export const PostLike = models.PostLike || mongoose.model<IPostLike>("PostLike", PostLikeSchema);
