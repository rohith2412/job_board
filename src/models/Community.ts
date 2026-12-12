import mongoose, { Schema, models, type Types } from "mongoose";

import { COMMUNITY_ABOUT_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULES_MAX } from "@/lib/community-limits";

export { COMMUNITY_ABOUT_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULES_MAX };

// A community anyone can join. Its creator (the owner) writes the description and the posting rules and
// can take down any post or comment in it. There's no member limit.
export interface ICommunity {
  name: string;
  slug: string;
  about: string;
  rules: string;
  // Set by the owner: a wide cover photo and a square picture (both on R2). Empty means the plain colour.
  banner: string;
  image: string;
  owner: Types.ObjectId;
  memberCount: number;
  postCount: number;
  createdAt: Date;
}

const CommunitySchema = new Schema<ICommunity>(
  {
    name: { type: String, required: true, maxlength: COMMUNITY_NAME_MAX },
    slug: { type: String, required: true, unique: true },
    about: { type: String, default: "", maxlength: COMMUNITY_ABOUT_MAX },
    rules: { type: String, default: "", maxlength: COMMUNITY_RULES_MAX },
    banner: { type: String, default: "" },
    image: { type: String, default: "" },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    memberCount: { type: Number, default: 0 },
    postCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);
CommunitySchema.index({ memberCount: -1, _id: -1 });

export const Community = models.Community || mongoose.model<ICommunity>("Community", CommunitySchema);
