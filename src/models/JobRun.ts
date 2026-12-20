import mongoose, { Schema, models } from "mongoose";

// One run of the job search (the Mac's hourly run, or "Run now" in the admin panel): what it did and the jobs it
// posted, for the admin panel's record of runs. Kept for 60 days.
export interface IJobRun {
  source: "mac" | "admin";
  startedAt: Date;
  durationMs: number;
  checked: number;
  newJobs: number;
  closedJobs: number;
  published: number;
  companiesAdded: number;
  logosAdded: number;
  feedJobsAdded: number;
  // The jobs that went live in this run (at most 300; postedCount has them all).
  posted: { slug: string; title: string; company: string }[];
  postedCount: number;
  problems: string[];
}

const JobRunSchema = new Schema<IJobRun>(
  {
    source: { type: String, required: true },
    startedAt: { type: Date, required: true },
    durationMs: { type: Number, default: 0 },
    checked: { type: Number, default: 0 },
    newJobs: { type: Number, default: 0 },
    closedJobs: { type: Number, default: 0 },
    published: { type: Number, default: 0 },
    companiesAdded: { type: Number, default: 0 },
    logosAdded: { type: Number, default: 0 },
    feedJobsAdded: { type: Number, default: 0 },
    posted: { type: [{ _id: false, slug: String, title: String, company: String }], default: [] },
    postedCount: { type: Number, default: 0 },
    problems: { type: [String], default: [] },
  },
  { collection: "job_runs", versionKey: false },
);
// Also serves "newest first".
JobRunSchema.index({ startedAt: 1 }, { expireAfterSeconds: 60 * 86_400 });

export const JobRun = models.JobRun || mongoose.model<IJobRun>("JobRun", JobRunSchema);
