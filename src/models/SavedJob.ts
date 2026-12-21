import mongoose, { Schema, models } from "mongoose";

export interface ISavedJob {
  slug: string;
  title: string;
  company: string;
  location: string;
  snippet: string;
  link: string;
  salary: string;
  source: string;
  featured: boolean;
  experienceType: string;
  description: string;
  // true: the full description is in D1 (lib/job-text), and the snippet is its start. false: the snippet is all of it.
  // Not set: not known yet; the job engine looks for it (career-pages/texts), last at textTriedAt.
  fullText?: boolean;
  textTriedAt?: Date;
  applyUrl: string;
  postedByEmail: string;
  // When the company took the job down (set for jobs read from career pages); closed jobs are no longer featured.
  closedAt?: Date;
  createdAt: Date;
}

const SavedJobSchema = new Schema<ISavedJob>(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    company: { type: String, default: "" },
    location: { type: String, default: "" },
    snippet: { type: String, default: "" },
    link: { type: String, required: true, unique: true },
    salary: { type: String, default: "" },
    source: { type: String, required: true },
    featured: { type: Boolean, default: false },
    experienceType: { type: String, default: "Full-time" },
    description: { type: String, default: "" },
    fullText: { type: Boolean },
    textTriedAt: { type: Date },
    applyUrl: { type: String, default: "" },
    postedByEmail: { type: String, default: "" },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

// The jobs board lists featured jobs newest first; duplicate checks look jobs up by apply link and by company.
SavedJobSchema.index({ featured: 1, createdAt: -1 });
SavedJobSchema.index({ applyUrl: 1 });
SavedJobSchema.index({ company: 1, featured: 1 });

export const SavedJob =
  models.SavedJob || mongoose.model<ISavedJob>("SavedJob", SavedJobSchema);
