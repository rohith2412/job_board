import mongoose, { Schema, models } from "mongoose";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/application-status";

export { APPLICATION_STATUSES, type ApplicationStatus };

export interface IApplication {
  jobSlug: string;
  jobTitle: string;
  companyEmail: string;
  applicantName: string;
  applicantEmail: string;
  resumeUrl: string;
  note: string;
  status: ApplicationStatus;
  /** The employer's private notes on this applicant. */
  employerNote: string;
  createdAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
  {
    jobSlug: { type: String, required: true },
    jobTitle: { type: String, required: true },
    companyEmail: { type: String, default: "" },
    applicantName: { type: String, required: true },
    applicantEmail: { type: String, required: true },
    resumeUrl: { type: String, default: "" },
    note: { type: String, default: "" },
    status: { type: String, enum: APPLICATION_STATUSES, default: "new" },
    employerNote: { type: String, default: "" },
  },
  { timestamps: true }
);

export const Application =
  models.Application ||
  mongoose.model<IApplication>("Application", ApplicationSchema);
