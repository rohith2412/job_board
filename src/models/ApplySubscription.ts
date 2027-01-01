import mongoose, { Schema, models } from "mongoose";
import type { BundlePlanId } from "@/lib/bundle-plans";
import type { IEmailSubscription } from "@/models/EmailSubscription";

// Who has auto apply Premium, one per account. Copied from Stripe like the hiring emails' plans, with the same fields.
export type IApplySubscription = Omit<IEmailSubscription, "plan"> & { plan: "year" | "month" | BundlePlanId };
const ApplySubscriptionSchema = new Schema<IApplySubscription>(
  {
    account: { type: String, required: true, unique: true },
    plan: { type: String, enum: ["year", "month", "all-year", "all-month"], required: true },
    status: { type: String, enum: ["active", "unpaid", "ended"], required: true },
    paidUntil: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    customerId: { type: String, required: true },
    subscriptionId: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "apply_subscriptions", versionKey: false }
);

export const ApplySubscription = models.ApplySubscription || mongoose.model<IApplySubscription>("ApplySubscription", ApplySubscriptionSchema);
