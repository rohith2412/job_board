import mongoose, { Schema, models, type Types } from "mongoose";
import { TOPICS } from "@/lib/topics";

export const POST_TEXT_MAX = 2000;
export const POST_IMAGES_MAX = 4;

export type PostImage = { url: string; width: number; height: number };

// A feed post: text, up to four photos, or both. Job posts are shared by Reblet's own account.
export interface IPost {
  author: Types.ObjectId;
  text: string;
  images: PostImage[];
  jobSlug?: string;
  topic?: string;
  // Set for a post made inside a community; those show in the community, not on the home feed.
  community?: Types.ObjectId;
  likeCount: number;
  commentCount: number;
  // Set when the author changes the text after posting; shown as "(edited)".
  editedAt?: Date;
  createdAt: Date;
}

const PostSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    text: { type: String, default: "", maxlength: POST_TEXT_MAX },
    images: [
      {
        _id: false,
        url: { type: String, required: true },
        width: { type: Number, required: true },
        height: { type: Number, required: true },
      },
    ],
    jobSlug: { type: String },
    topic: { type: String, enum: TOPICS.map((t) => t.value) },
    community: { type: Schema.Types.ObjectId, ref: "Community" },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

PostSchema.index({ createdAt: -1, _id: -1 });
PostSchema.index({ author: 1, createdAt: -1 });
PostSchema.index({ community: 1, createdAt: -1 }, { sparse: true });

export const Post = models.Post || mongoose.model<IPost>("Post", PostSchema);
