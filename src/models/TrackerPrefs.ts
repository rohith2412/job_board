import mongoose, { Schema, models } from "mongoose";

// One person's company choices in the job tracker: companies they never want to see, and ones they follow.
export interface ITrackerPrefs {
  userId: string;
  hiddenCompanies: string[];
  starredCompanies: string[];
}

const TrackerPrefsSchema = new Schema<ITrackerPrefs>(
  {
    userId: { type: String, required: true, unique: true },
    hiddenCompanies: { type: [String], default: [] },
    starredCompanies: { type: [String], default: [] },
  },
  { collection: "tracker_prefs" },
);

export const TrackerPrefs = models.TrackerPrefs || mongoose.model<ITrackerPrefs>("TrackerPrefs", TrackerPrefsSchema);
