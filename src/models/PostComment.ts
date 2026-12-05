import mongoose, { Schema, models, type Types } from "mongoose";

export const COMMENT_TEXT_MAX = 500;

export interface IPostComment {
  post: Types.ObjectId;
  author: Types.ObjectId;
  text: string;
  createdAt: Date;
}

const PostCommentSchema = new Schema<IPostComment>(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, maxlength: COMMENT_TEXT_MAX },
  },
  { timestamps: true }
);

PostCommentSchema.index({ post: 1, createdAt: 1 });

export const PostComment = models.PostComment || mongoose.model<IPostComment>("PostComment", PostCommentSchema);
