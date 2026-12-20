import mongoose, { Schema, models, type Types } from "mongoose";

export const DISCOVERY_STATUSES = ["candidate", "checking", "added", "exists", "too_few", "unreadable"] as const;
export type DiscoveryStatus = (typeof DISCOVERY_STATUSES)[number];

// A company job board found in a public job list or in links Reblet already has, and what checking it showed:
// added to monitoring, already monitored, too few US/Canada jobs, or unreadable. Boards that didn't qualify are
// looked at again later.
export interface IDiscoveredBoard {
  // "<type>:<token>", lower case.
  key: string;
  type: string;
  token: string;
  name: string;
  source: string;
  // How many listings in the sources placed this board's jobs in the US or Canada (checked first).
  regionHits: number;
  status: DiscoveryStatus;
  regionJobs: number;
  note: string;
  foundAt: Date;
  checkedAt?: Date;
  // A board that answered "not now" (rate limited, a bot check, down) isn't tried again before this.
  retryAfter?: Date;
  addedAt?: Date;
  company?: Types.ObjectId;
}

const DiscoveredBoardSchema = new Schema<IDiscoveredBoard>(
  {
    key: { type: String, required: true, unique: true },
    type: { type: String, required: true },
    token: { type: String, required: true },
    name: { type: String, required: true },
    source: { type: String, default: "" },
    regionHits: { type: Number, default: 0 },
    status: { type: String, enum: DISCOVERY_STATUSES, default: "candidate" },
    regionJobs: { type: Number, default: 0 },
    note: { type: String, default: "" },
    foundAt: { type: Date, default: Date.now },
    checkedAt: { type: Date },
    retryAfter: { type: Date },
    addedAt: { type: Date },
    company: { type: Schema.Types.ObjectId, ref: "MonitoredCompany" },
  },
  { collection: "discovered_boards", versionKey: false }
);

DiscoveredBoardSchema.index({ status: 1, regionHits: -1 });
DiscoveredBoardSchema.index({ addedAt: -1 }, { sparse: true });

export const DiscoveredBoard = models.DiscoveredBoard || mongoose.model<IDiscoveredBoard>("DiscoveredBoard", DiscoveredBoardSchema);
