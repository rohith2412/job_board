import Stripe from "stripe";
import { usingDemoDatabase } from "@/lib/demo-db";
import { connectDB } from "@/lib/mongodb";
import { decrypt, encrypt } from "@/lib/secret-box";
import { HiringInbox } from "@/models/HiringInbox";
import { JobContact } from "@/models/JobContact";
import { PaymentSettings, type IPaymentSettings } from "@/models/PaymentSettings";

// The Stripe settings for the hiring emails: the secret key, the signing secret of the /api/emails/webhook endpoint (not
// the one the site's other two endpoints use) and whether they're on sale. Auto apply Premium is paid through the same
// key and endpoint, with its own switch. The admin saves them on the admin page
// (Payments) and they work at once, without a new deploy. The secrets are saved encrypted (secret-box.ts).
const ID = "hiring_emails";

export type PaymentConfig = { secretKey: string; webhookSecret: string; onSale: boolean; applyOnSale: boolean };

// ---- Reading ----

type KeyKind = "live" | "test" | "";
export const keyKind = (key: string): KeyKind => (/^(sk|rk)_live_/.test(key) ? "live" : /^(sk|rk)_test_/.test(key) ? "test" : "");
// The demo only takes test keys, so it can never charge a real card; the live site only takes live ones, so nobody
// gets in with a test card.
export const rightKey = (key: string) => keyKind(key) === (usingDemoDatabase() ? "test" : "live");

async function saved(): Promise<PaymentConfig> {
  await connectDB();
  const s = await PaymentSettings.findById(ID).lean<IPaymentSettings>();
  return { secretKey: decrypt("secretKey", s?.secretKey), webhookSecret: decrypt("webhookSecret", s?.webhookSecret), onSale: s?.onSale ?? false, applyOnSale: s?.applyOnSale ?? false };
}

// What the site uses now. A key of the wrong kind counts as none.
export async function paymentConfig(): Promise<PaymentConfig> {
  const c = await saved();
  return rightKey(c.secretKey) ? c : { ...c, secretKey: "" };
}

// ---- The admin page ----

// What is saved, without the secrets themselves.
export type PaymentView = { demo: boolean; key: boolean; webhook: boolean; onSale: boolean; applyOnSale: boolean };

export async function paymentView(): Promise<PaymentView> {
  const { secretKey, webhookSecret, onSale, applyOnSale } = await saved();
  return { demo: usingDemoDatabase(), key: Boolean(secretKey), webhook: Boolean(webhookSecret), onSale, applyOnSale };
}

// One saved secret, for the admin who asks to see it.
export const showPaymentSecret = async (name: "secretKey" | "webhookSecret") => (await saved())[name];

export type PaymentChange = { secretKey?: unknown; webhookSecret?: unknown; onSale?: unknown; applyOnSale?: unknown };

// Saves what was changed and leaves the rest; "" removes a secret. Returns what is wrong, or "" when it's saved.
export async function savePaymentSettings(change: PaymentChange): Promise<string> {
  const demo = usingDemoDatabase();
  const now = await saved();
  const text = (v: unknown) => (typeof v === "string" ? v.trim() : undefined);
  const secretKey = text(change.secretKey), webhookSecret = text(change.webhookSecret);
  if (secretKey) {
    if (!/^(sk|rk)_(test|live)_\w{10,}$/.test(secretKey)) return "That isn't a Stripe secret key. It starts with sk_ or rk_.";
    if (!rightKey(secretKey)) return demo ? "The demo only takes a test key (sk_test_), so it can't charge real cards." : "The live site needs a live key (sk_live_).";
    try {
      // Reads one checkout: the thing the key has to be allowed to do.
      await new Stripe(secretKey).checkout.sessions.list({ limit: 1 });
    } catch (err) {
      return err instanceof Stripe.errors.StripeAuthenticationError || err instanceof Stripe.errors.StripePermissionError ? "Stripe refused this key. Copy it again from Stripe." : "Couldn't reach Stripe to check the key. Try again.";
    }
  }
  if (webhookSecret && !/^whsec_[\w+/=]{10,}$/.test(webhookSecret)) return "That isn't a webhook signing secret. It starts with whsec_.";

  const next = {
    secretKey: secretKey ?? now.secretKey,
    webhookSecret: webhookSecret ?? now.webhookSecret,
    onSale: typeof change.onSale === "boolean" ? change.onSale : now.onSale,
    applyOnSale: typeof change.applyOnSale === "boolean" ? change.applyOnSale : now.applyOnSale,
  };
  // Without Stripe's notices, renewals and cancellations would never reach the site.
  if ((next.onSale || next.applyOnSale) && !demo && !(next.secretKey && next.webhookSecret)) return "To sell, add both the Stripe key and the webhook secret.";
  if (change.onSale === true && !demo && !(await HiringInbox.exists({})) && !(await JobContact.exists({}))) return "There are no hiring emails on the live site yet. Load them first, or people would pay for an empty list.";

  await PaymentSettings.updateOne(
    { _id: ID },
    {
      $set: {
        onSale: next.onSale,
        applyOnSale: next.applyOnSale,
        ...(secretKey !== undefined && { secretKey: secretKey && encrypt("secretKey", secretKey) }),
        ...(webhookSecret !== undefined && { webhookSecret: webhookSecret && encrypt("webhookSecret", webhookSecret) }),
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
  return "";
}
