import mongoose, { Schema, models, type Types } from "mongoose";

export interface ICommentLike {
  comment: Types.ObjectId;
  user: Types.ObjectId;
  createdAt: Date;
}

const CommentLikeSchema = new Schema<ICommentLike>(
  {
    comment: { type: Schema.Types.ObjectId, ref: "PostComment", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

CommentLikeSchema.index({ comment: 1, user: 1 }, { unique: true });

export const CommentLike = models.CommentLike || mongoose.model<ICommentLike>("CommentLike", CommentLikeSchema);
