import mongoose, { Schema, models } from "mongoose";

// Cached link previews, one per URL, so each page is read once a week at most. data is null when it had none.
const LinkPreviewSchema = new Schema(
  {
    url: { type: String, required: true, unique: true },
    data: { type: Schema.Types.Mixed, default: null },
    fetchedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 7 },
  },
  { versionKey: false }
);

export const LinkPreviewCache = models.LinkPreview || mongoose.model("LinkPreview", LinkPreviewSchema);
