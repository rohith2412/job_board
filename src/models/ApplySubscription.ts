import mongoose, { Schema, models } from "mongoose";
import type { IEmailSubscription } from "@/models/EmailSubscription";

// Who has auto apply Premium, one per account. Copied from Stripe like the hiring emails' plans, with the same fields.
const ApplySubscriptionSchema = new Schema<IEmailSubscription>(
  {
    account: { type: String, required: true, unique: true },
    plan: { type: String, enum: ["quarter", "month"], required: true },
    status: { type: String, enum: ["active", "unpaid", "ended"], required: true },
    paidUntil: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    customerId: { type: String, required: true },
    subscriptionId: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "apply_subscriptions", versionKey: false }
);

export const ApplySubscription = models.ApplySubscription || mongoose.model<IEmailSubscription>("ApplySubscription", ApplySubscriptionSchema);
