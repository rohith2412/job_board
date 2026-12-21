import mongoose, { Schema, models } from "mongoose";

// The emails a job's own post gives applicants (career-pages/contacts). Kept apart from the job, so nothing the site
// sends to visitors carries them by accident; removed with the job.
export interface IJobContact {
  slug: string;
  company: string;
  emails: { email: string; kind: "hiring" | "person" | "general" }[];
  foundAt: Date;
}

const JobContactSchema = new Schema<IJobContact>(
  {
    slug: { type: String, required: true, unique: true },
    company: { type: String, default: "" },
    emails: { type: [{ _id: false, email: { type: String, required: true }, kind: { type: String, enum: ["hiring", "person", "general"], required: true } }], default: [] },
    foundAt: { type: Date, default: Date.now },
  },
  { collection: "job_contacts", versionKey: false }
);

export const JobContact = models.JobContact || mongoose.model<IJobContact>("JobContact", JobContactSchema);
