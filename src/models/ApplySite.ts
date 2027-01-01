import mongoose, { Schema, models } from "mongoose";

// How often auto apply's forms go through on each job site, for everyone together. Says which sites are reliable.
export interface IApplySite {
  _id: string; // The host, such as jobs.ashbyhq.com.
  sent: number;
  failed: number;
}

const ApplySiteSchema = new Schema<IApplySite>(
  { _id: { type: String, required: true }, sent: { type: Number, default: 0 }, failed: { type: Number, default: 0 } },
  { collection: "apply_sites", versionKey: false }
);

export const ApplySite = models.ApplySite || mongoose.model<IApplySite>("ApplySite", ApplySiteSchema);
