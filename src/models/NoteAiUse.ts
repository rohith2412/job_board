import mongoose, { Schema, models, type Types } from "mongoose";

// One AI writing request in notes, kept for a day to enforce the daily limit.
export interface INoteAiUse {
  owner: Types.ObjectId;
  createdAt: Date;
}

const NoteAiUseSchema = new Schema<INoteAiUse>({ owner: { type: Schema.Types.ObjectId, ref: "User", required: true } }, { timestamps: { createdAt: true, updatedAt: false } });

NoteAiUseSchema.index({ owner: 1, createdAt: -1 });
NoteAiUseSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86_400 });

export const NoteAiUse = models.NoteAiUse || mongoose.model<INoteAiUse>("NoteAiUse", NoteAiUseSchema);
