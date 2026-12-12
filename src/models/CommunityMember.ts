import mongoose, { Schema, models, type Types } from "mongoose";

// One person in one community. The owner has a row too, with role "owner".
export interface ICommunityMember {
  community: Types.ObjectId;
  user: Types.ObjectId;
  role: "owner" | "member";
  createdAt: Date;
}

const CommunityMemberSchema = new Schema<ICommunityMember>(
  {
    community: { type: Schema.Types.ObjectId, ref: "Community", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "member"], default: "member" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
CommunityMemberSchema.index({ community: 1, user: 1 }, { unique: true });
CommunityMemberSchema.index({ user: 1, createdAt: -1 });

export const CommunityMember = models.CommunityMember || mongoose.model<ICommunityMember>("CommunityMember", CommunityMemberSchema);
