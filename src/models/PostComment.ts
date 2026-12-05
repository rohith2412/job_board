import mongoose, { Schema, models, type Types } from "mongoose";

export const COMMENT_TEXT_MAX = 500;

export interface IPostComment {
  post: Types.ObjectId;
  author: Types.ObjectId;
  // Set on replies; replies are one level deep (a reply to a reply attaches to the same top comment).
  parent?: Types.ObjectId;
  text: string;
  likeCount: number;
  createdAt: Date;
}

const PostCommentSchema = new Schema<IPostComment>(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: Schema.Types.ObjectId, ref: "PostComment" },
    text: { type: String, required: true, maxlength: COMMENT_TEXT_MAX },
    likeCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

PostCommentSchema.index({ post: 1, createdAt: 1 });

export const PostComment = models.PostComment || mongoose.model<IPostComment>("PostComment", PostCommentSchema);
