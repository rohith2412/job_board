import mongoose, { Schema, models } from "mongoose";

// One person's progress on one job in the job tracker: where their application stands and their own note.
// The title and company are copied in, so the row still reads right after the job closes.
export interface ITrackerEntry {
  userId: string;
  jobSlug: string;
  status: string;
  note: string;
  title: string;
  company: string;
  appliedAt?: Date;
  updatedAt: Date;
}

const TrackerEntrySchema = new Schema<ITrackerEntry>(
  {
    userId: { type: String, required: true },
    jobSlug: { type: String, required: true },
    status: { type: String, default: "" },
    note: { type: String, default: "" },
    title: { type: String, default: "" },
    company: { type: String, default: "" },
    appliedAt: { type: Date },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "tracker_entries" },
);

TrackerEntrySchema.index({ userId: 1, jobSlug: 1 }, { unique: true });

export const TrackerEntry = models.TrackerEntry || mongoose.model<ITrackerEntry>("TrackerEntry", TrackerEntrySchema);
