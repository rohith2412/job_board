import mongoose, { Schema, models, type Types } from "mongoose";

// A post the user saved for later (only they can see their saves).
export interface IBookmark {
  post: Types.ObjectId;
  user: Types.ObjectId;
  createdAt: Date;
}

const BookmarkSchema = new Schema<IBookmark>(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

BookmarkSchema.index({ user: 1, post: 1 }, { unique: true });
BookmarkSchema.index({ user: 1, createdAt: -1 });

export const Bookmark = models.Bookmark || mongoose.model<IBookmark>("Bookmark", BookmarkSchema);
