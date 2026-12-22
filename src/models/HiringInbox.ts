import mongoose, { Schema, models } from "mongoose";

// A company's shared inbox for applicants (careers@, jobs@, info@), with the company's industry. Never a person's own
// address: those stay with the job whose post gave them (JobContact), also on the hiring emails page.
export interface IHiringInbox {
  email: string;
  kind: "hiring" | "general";
  company: string;
  industry: string;
  foundAt: Date;
}

const HiringInboxSchema = new Schema<IHiringInbox>(
  {
    email: { type: String, required: true, unique: true },
    kind: { type: String, enum: ["hiring", "general"], required: true },
    company: { type: String, required: true },
    industry: { type: String, default: "Other" },
    foundAt: { type: Date, default: Date.now },
  },
  { collection: "hiring_inboxes", versionKey: false }
);

export const HiringInbox = models.HiringInbox || mongoose.model<IHiringInbox>("HiringInbox", HiringInboxSchema);
