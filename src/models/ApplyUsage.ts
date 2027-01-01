import mongoose, { Schema, models } from "mongoose";
import type { Usage } from "@/lib/apply-usage";

// How many applications auto apply sent for an account today and this month. Only numbers: never which jobs, and nothing
// from the person's resume or answers, which stay in their browser. `rev` keeps two requests at once from both counting
// from the same number.
export interface IApplyUsage extends Usage {
  account: string;
  rev: number;
}

const ApplyUsageSchema = new Schema<IApplyUsage>(
  {
    account: { type: String, required: true, unique: true },
    day: { type: String, default: "" },
    dayUsed: { type: Number, default: 0 },
    tries: { type: Number, default: 0 },
    month: { type: String, default: "" },
    monthUsed: { type: Number, default: 0 },
    passes: { type: [{ _id: false, id: String, host: String, at: Number }], default: [] },
    browser: { type: String, default: "", index: true },
    rev: { type: Number, default: 0 },
  },
  { collection: "apply_usage", versionKey: false }
);

export const ApplyUsage = models.ApplyUsage || mongoose.model<IApplyUsage>("ApplyUsage", ApplyUsageSchema);
