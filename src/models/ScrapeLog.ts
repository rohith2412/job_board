import mongoose, { Schema, models, type Types } from "mongoose";
import { FETCH_OUTCOMES, type FetchOutcome } from "./MonitoredCompany";

// One check of one company's career page: when, what came back and how long it took. Kept for 2 days.
export interface IScrapeLog {
  company: Types.ObjectId;
  url: string;
  finalUrl: string;
  outcome: FetchOutcome;
  statusCode?: number;
  durationMs: number;
  bytes: number;
  changed: boolean;
  attempts: number;
  error: string;
  trigger: "manual" | "scheduled";
  // How jobs were read, and what came of it.
  method: string;
  source: string;
  requests: number;
  jobsFound: number;
  jobsInRegion: number;
  newJobs: number;
  changedJobs: number;
  closedJobs: number;
  published: number;
  duplicates: number;
  createdAt: Date;
}

const ScrapeLogSchema = new Schema<IScrapeLog>(
  {
    company: { type: Schema.Types.ObjectId, ref: "MonitoredCompany", required: true },
    url: { type: String, required: true },
    finalUrl: { type: String, default: "" },
    outcome: { type: String, enum: FETCH_OUTCOMES, required: true },
    statusCode: { type: Number },
    durationMs: { type: Number, default: 0 },
    bytes: { type: Number, default: 0 },
    changed: { type: Boolean, default: false },
    attempts: { type: Number, default: 1 },
    error: { type: String, default: "" },
    trigger: { type: String, enum: ["manual", "scheduled"], default: "scheduled" },
    method: { type: String, default: "" },
    source: { type: String, default: "" },
    requests: { type: Number, default: 0 },
    jobsFound: { type: Number, default: 0 },
    jobsInRegion: { type: Number, default: 0 },
    newJobs: { type: Number, default: 0 },
    changedJobs: { type: Number, default: 0 },
    closedJobs: { type: Number, default: 0 },
    published: { type: Number, default: 0 },
    duplicates: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "scraping_logs", versionKey: false }
);

ScrapeLogSchema.index({ company: 1, createdAt: -1 });
// The dashboard sums the last day's checks.
ScrapeLogSchema.index({ createdAt: -1 });
// Old entries delete themselves after 2 days: more than that fills the 512 MB database.
ScrapeLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 86_400 });

export const ScrapeLog = models.ScrapeLog || mongoose.model<IScrapeLog>("ScrapeLog", ScrapeLogSchema);
