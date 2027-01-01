import mongoose, { Schema, models } from "mongoose";
import type { BundlePlanId } from "@/lib/bundle-plans";

// Who has a plan for the hiring emails, one per account. Copied from Stripe, which has the last word: nothing here
// about cards or payments. `account` is the account's email in lower case: signing in with Google and with a password
// give the same person different ids, but the same email.
export interface IEmailSubscription {
  account: string;
  plan: "quarter" | "month" | BundlePlanId;
  status: "active" | "unpaid" | "ended";
  paidUntil: Date;
  // When it stops, if they cancelled.
  endsAt: Date | null;
  customerId: string;
  subscriptionId: string;
  updatedAt: Date;
}

const EmailSubscriptionSchema = new Schema<IEmailSubscription>(
  {
    account: { type: String, required: true, unique: true },
    plan: { type: String, enum: ["quarter", "month", "all-year", "all-month"], required: true },
    status: { type: String, enum: ["active", "unpaid", "ended"], required: true },
    paidUntil: { type: Date, required: true },
    endsAt: { type: Date, default: null },
    customerId: { type: String, required: true },
    subscriptionId: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "email_subscriptions", versionKey: false }
);

export const EmailSubscription = models.EmailSubscription || mongoose.model<IEmailSubscription>("EmailSubscription", EmailSubscriptionSchema);
