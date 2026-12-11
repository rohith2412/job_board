import mongoose, { Schema, models } from "mongoose";

export const POST_KINDS = ["spotlight", "roundup", "popular", "blog", "student", "about", "drawing", "note", "template", "carousel", "poll", "recap", "milestone", "payout", "custom"] as const;
// Posts that promote Reblet itself, put in the weekly calendar's slots by autopilot. It makes them itself, except
// notes pages and carousels, which only go out when added as drafts.
export const PROMO_KINDS = ["about", "drawing", "note", "template", "carousel", "poll", "recap", "milestone", "payout"] as const;
export type PostKind = (typeof POST_KINDS)[number];

export interface ILinkedInPost {
  content: string;
  profile: "personal1" | "personal2";
  status: "draft" | "scheduled" | "publishing" | "posted" | "failed";
  jobSlugs: string[];
  // What the post is about; ref names the blog slug or featured student it shares.
  kind?: PostKind;
  ref?: string;
  // An image shown under the text (a public URL in our R2 bucket), uploaded to LinkedIn when the post goes out.
  image?: string;
  imageAlt?: string;
  // A LinkedIn poll posted with the text: 2 to 4 options.
  poll?: { question: string; options: string[] };
  // The weekly calendar slot (e.g. "MON-2") autopilot filled with this post.
  slotId?: string;
  scheduledFor?: Date;
  postedAt?: Date;
  lastError?: string;
  publishedUrns?: string[];
  createdAt: Date;
}

const LinkedInPostSchema = new Schema<ILinkedInPost>(
  {
    content: { type: String, required: true },
    profile: {
      type: String,
      enum: ["personal1", "personal2"],
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "scheduled", "publishing", "posted", "failed"],
      default: "draft",
    },
    jobSlugs: [{ type: String }],
    kind: { type: String, enum: POST_KINDS },
    ref: { type: String },
    image: { type: String },
    imageAlt: { type: String },
    poll: { type: new Schema({ question: String, options: [String] }, { _id: false }), default: undefined },
    slotId: { type: String },
    scheduledFor: { type: Date },
    postedAt: { type: Date },
    lastError: { type: String },
    publishedUrns: [{ type: String }],
  },
  { timestamps: true }
);

// In development a hot reload keeps the first compiled model, so a schema change replaces it.
if (models.LinkedInPost && !(models.LinkedInPost.schema.path("kind") as unknown as { enumValues?: string[] })?.enumValues?.includes("payout")) delete mongoose.models.LinkedInPost;
export const LinkedInPost =
  models.LinkedInPost ||
  mongoose.model<ILinkedInPost>("LinkedInPost", LinkedInPostSchema);
