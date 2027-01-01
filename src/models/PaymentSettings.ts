import mongoose, { Schema, models } from "mongoose";

// The Stripe settings saved on the admin page, one record. The two secrets are encrypted (payment-settings.ts).
export interface IPaymentSettings {
  _id: string;
  secretKey?: string;
  webhookSecret?: string;
  onSale: boolean;
  applyOnSale?: boolean;
  updatedAt: Date;
}

const PaymentSettingsSchema = new Schema<IPaymentSettings>(
  {
    _id: { type: String, required: true },
    secretKey: String,
    webhookSecret: String,
    onSale: { type: Boolean, default: false },
    applyOnSale: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "payment_settings", versionKey: false }
);

export const PaymentSettings = models.PaymentSettings || mongoose.model<IPaymentSettings>("PaymentSettings", PaymentSettingsSchema);
