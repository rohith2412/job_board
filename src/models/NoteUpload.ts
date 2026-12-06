import mongoose, { Schema, models, type Types } from "mongoose";

// A photo or video someone uploaded to their notes, kept for a day to enforce the daily upload limits.
export interface INoteUpload {
  owner: Types.ObjectId;
  kind: "image" | "video";
  size: number;
  key: string;
  createdAt: Date;
}

const NoteUploadSchema = new Schema<INoteUpload>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["image", "video"], required: true },
    size: { type: Number, required: true },
    key: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

NoteUploadSchema.index({ owner: 1, createdAt: -1 });
NoteUploadSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 86_400 });

export const NoteUpload = models.NoteUpload || mongoose.model<INoteUpload>("NoteUpload", NoteUploadSchema);
