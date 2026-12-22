import mongoose, { Schema, models } from "mongoose";

// The Stripe settings saved on the admin page, one record. The two secrets are encrypted (payment-settings.ts).
export interface IPaymentSettings {
  _id: string;
  // Whether the site uses these or the ones in Vercel.
  source: "vercel" | "admin";
  secretKey?: string;
  webhookSecret?: string;
  onSale: boolean;
  updatedAt: Date;
}

const PaymentSettingsSchema = new Schema<IPaymentSettings>(
  {
    _id: { type: String, required: true },
    source: { type: String, enum: ["vercel", "admin"], default: "vercel" },
    secretKey: String,
    webhookSecret: String,
    onSale: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "payment_settings", versionKey: false }
);

export const PaymentSettings = models.PaymentSettings || mongoose.model<IPaymentSettings>("PaymentSettings", PaymentSettingsSchema);
