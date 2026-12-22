import mongoose, { Schema, models } from "mongoose";

// A variable the admin added on the admin page, by name. The value is encrypted (secret-box.ts).
export interface ISiteVariable {
  _id: string;
  value: string;
  updatedAt: Date;
}

const SiteVariableSchema = new Schema<ISiteVariable>(
  {
    _id: { type: String, required: true },
    value: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "site_variables", versionKey: false }
);

export const SiteVariable = models.SiteVariable || mongoose.model<ISiteVariable>("SiteVariable", SiteVariableSchema);
