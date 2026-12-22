import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import Stripe from "stripe";
import { usingDemoDatabase } from "@/lib/demo-db";
import { connectDB } from "@/lib/mongodb";
import { HiringInbox } from "@/models/HiringInbox";
import { PaymentSettings, type IPaymentSettings } from "@/models/PaymentSettings";

// The Stripe settings for the hiring emails, from one of two places the admin picks on the admin page (Payments):
//   - Vercel: STRIPE_SECRET_KEY, STRIPE_EMAILS_WEBHOOK_SECRET (the signing secret of the /api/emails/webhook endpoint,
//     not the one the site's other two endpoints use) and HIRING_EMAILS_ON_SALE=1. The demo reads
//     STRIPE_TEST_SECRET_KEY first. Used until the admin picks otherwise.
//   - the admin page: the same three, saved in the database. The secrets are encrypted with a key made from the site's
//     sign-in secret, so a copy of the database alone doesn't give them away, and they are never sent back to a browser.
const ID = "hiring_emails";

export type PaymentConfig = { secretKey: string; webhookSecret: string; onSale: boolean };
type Name = "secretKey" | "webhookSecret";

// ---- Encryption ----

function lock(): Buffer {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is not set");
  return Buffer.from(hkdfSync("sha256", secret, "", "reblet-payment-settings", 32));
}

export function encrypt(name: Name, text: string): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", lock(), iv).setAAD(Buffer.from(name));
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}

// Empty when there is nothing saved, or it can't be read any more (the sign-in secret changed): it has to be entered again.
export function decrypt(name: Name, saved?: string): string {
  if (!saved) return "";
  try {
    const raw = Buffer.from(saved, "base64");
    const d = createDecipheriv("aes-256-gcm", lock(), raw.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(name)).setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return "";
  }
}

// ---- Reading ----

type KeyKind = "live" | "test" | "";
export const keyKind = (key: string): KeyKind => (/^(sk|rk)_live_/.test(key) ? "live" : /^(sk|rk)_test_/.test(key) ? "test" : "");
// The demo only takes test keys, so it can never charge a real card; the live site only takes live ones, so nobody
// gets in with a test card.
export const rightKey = (key: string) => keyKind(key) === (usingDemoDatabase() ? "test" : "live");

function fromVercel(): PaymentConfig {
  const { STRIPE_SECRET_KEY = "", STRIPE_TEST_SECRET_KEY = "", STRIPE_EMAILS_WEBHOOK_SECRET = "", HIRING_EMAILS_ON_SALE } = process.env;
  return { secretKey: (usingDemoDatabase() && STRIPE_TEST_SECRET_KEY) || STRIPE_SECRET_KEY, webhookSecret: STRIPE_EMAILS_WEBHOOK_SECRET, onSale: HIRING_EMAILS_ON_SALE === "1" };
}

async function saved(): Promise<IPaymentSettings | null> {
  await connectDB();
  return PaymentSettings.findById(ID).lean<IPaymentSettings>();
}
const fromAdmin = (s: IPaymentSettings | null): PaymentConfig => ({ secretKey: decrypt("secretKey", s?.secretKey), webhookSecret: decrypt("webhookSecret", s?.webhookSecret), onSale: s?.onSale ?? false });

// What the site uses now. A key of the wrong kind counts as none.
export async function paymentConfig(): Promise<PaymentConfig> {
  const s = await saved();
  const c = s?.source === "admin" ? fromAdmin(s) : fromVercel();
  return rightKey(c.secretKey) ? c : { ...c, secretKey: "" };
}

// ---- The admin page ----

export type PaymentPlace = { key: { kind: KeyKind; end: string; right: boolean } | null; webhook: boolean; onSale: boolean };
export type PaymentView = { source: "vercel" | "admin"; demo: boolean; vercel: PaymentPlace; admin: PaymentPlace };

// What is set in each place, without the secrets: only a key's kind and its last four characters.
const describe = (c: PaymentConfig): PaymentPlace => ({ key: c.secretKey ? { kind: keyKind(c.secretKey), end: c.secretKey.slice(-4), right: rightKey(c.secretKey) } : null, webhook: Boolean(c.webhookSecret), onSale: c.onSale });

export async function paymentView(): Promise<PaymentView> {
  const s = await saved();
  return { source: s?.source ?? "vercel", demo: usingDemoDatabase(), vercel: describe(fromVercel()), admin: describe(fromAdmin(s)) };
}

export type PaymentChange = { source?: unknown; secretKey?: unknown; webhookSecret?: unknown; onSale?: unknown };

// Saves what was changed and leaves the rest; "" removes a secret. Returns what is wrong, or "" when it's saved.
export async function savePaymentSettings(change: PaymentChange): Promise<string> {
  const demo = usingDemoDatabase();
  const before = await saved(), now = { source: before?.source ?? "vercel", ...fromAdmin(before) };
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
    source: change.source === "admin" || change.source === "vercel" ? change.source : now.source,
    secretKey: secretKey ?? now.secretKey,
    webhookSecret: webhookSecret ?? now.webhookSecret,
    onSale: typeof change.onSale === "boolean" ? change.onSale : now.onSale,
  };
  if (next.source === "admin" && !next.secretKey) return "Add your Stripe key here first.";
  // Without Stripe's notices, renewals and cancellations would never reach the site.
  if (next.onSale && !demo && !(next.secretKey && next.webhookSecret)) return "To sell, add both the Stripe key and the webhook secret.";
  if (change.onSale === true && !demo && !(await HiringInbox.exists({}))) return "There are no hiring emails on the live site yet. Load them first, or people would pay for an empty list.";

  await PaymentSettings.updateOne(
    { _id: ID },
    {
      $set: {
        source: next.source,
        onSale: next.onSale,
        ...(secretKey !== undefined && { secretKey: secretKey && encrypt("secretKey", secretKey) }),
        ...(webhookSecret !== undefined && { webhookSecret: webhookSecret && encrypt("webhookSecret", webhookSecret) }),
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
  return "";
}
