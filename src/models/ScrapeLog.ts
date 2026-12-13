import mongoose, { Schema, models, type Types } from "mongoose";
import { FETCH_OUTCOMES, type FetchOutcome } from "./MonitoredCompany";

// One check of one company's career page: when, what came back and how long it took. Kept for 30 days.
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
    createdAt: { type: Date, default: Date.now },
  },
  { collection: "scraping_logs", versionKey: false }
);

ScrapeLogSchema.index({ company: 1, createdAt: -1 });
// Old entries delete themselves after 30 days.
ScrapeLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 86_400 });

export const ScrapeLog = models.ScrapeLog || mongoose.model<IScrapeLog>("ScrapeLog", ScrapeLogSchema);
