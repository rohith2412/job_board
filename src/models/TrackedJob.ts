import mongoose, { Schema, models, type Types } from "mongoose";

export const PUBLICATIONS = ["none", "queued", "publishing", "published", "duplicate", "skipped", "expired"] as const;
export type Publication = (typeof PUBLICATIONS)[number];

// A job seen on a monitored company's board, kept to notice when it's new, changes or closes. Only jobs that may be
// open to the US or Canada are kept (or whose place isn't known until their own page is read).
export interface ITrackedJob {
  company: Types.ObjectId;
  externalId: string;
  title: string;
  url: string;
  locations: string[];
  remote: boolean;
  department: string;
  employmentType: string;
  salary: string;
  postedAt?: Date;
  // Postings of one role in several places share it.
  roleKey: string;
  fingerprint: string;
  firstSeenAt: Date;
  lastSeenAt: Date;
  changedAt?: Date;
  // Complete reads in a row the job was missing from; it's closed at two.
  missedChecks: number;
  closedAt?: Date;
  // Whether it went on Reblet: waiting its turn, published, already there from another source, or skipped.
  publication: Publication;
  queuedAt?: Date;
  publishedAt?: Date;
  jobSlug?: string;
  // Why it wasn't published itself ("same link", "same role", "not in US/Canada", ...).
  note: string;
  // Held only while queued; descriptions live on the published job.
  description: string;
}

const TrackedJobSchema = new Schema<ITrackedJob>(
  {
    company: { type: Schema.Types.ObjectId, ref: "MonitoredCompany", required: true },
    externalId: { type: String, required: true },
    title: { type: String, required: true },
    url: { type: String, required: true },
    locations: { type: [String], default: [] },
    remote: { type: Boolean, default: false },
    department: { type: String, default: "" },
    employmentType: { type: String, default: "" },
    salary: { type: String, default: "" },
    postedAt: { type: Date },
    roleKey: { type: String, default: "" },
    fingerprint: { type: String, default: "" },
    firstSeenAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    changedAt: { type: Date },
    missedChecks: { type: Number, default: 0 },
    closedAt: { type: Date },
    publication: { type: String, enum: PUBLICATIONS, default: "none" },
    queuedAt: { type: Date },
    publishedAt: { type: Date },
    jobSlug: { type: String },
    note: { type: String, default: "" },
    description: { type: String, default: "" },
  },
  { collection: "tracked_jobs", versionKey: false }
);

TrackedJobSchema.index({ company: 1, externalId: 1 }, { unique: true });
// The publisher takes queued jobs, newest first.
TrackedJobSchema.index({ publication: 1, queuedAt: -1 });
// The dashboard counts what happened today.
TrackedJobSchema.index({ publishedAt: -1 }, { sparse: true });
TrackedJobSchema.index({ firstSeenAt: -1 });
// Closed jobs are forgotten after 60 days.
TrackedJobSchema.index({ closedAt: 1 }, { expireAfterSeconds: 60 * 86_400 });

export const TrackedJob = models.TrackedJob || mongoose.model<ITrackedJob>("TrackedJob", TrackedJobSchema);
