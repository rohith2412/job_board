import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

// The live site's rules from start to finish: the admin saves keys on the admin page, starts selling, someone buys. Runs
// on the demo database (node scripts/test-demo.mjs) while the code believes it's the live site; Stripe is a stand-in.
const enabled = process.env.DEMO_DB_TESTS === "1";
const who = `t${Date.now().toString(36)}-live@example.com`;
const state = vi.hoisted(() => ({ email: null as string | null, admin: false, keys: [] as string[] }));
vi.mock("stripe", async (original) => {
  const Real = (await original<typeof import("stripe")>()).default;
  return {
    default: class {
      static errors = Real.errors;
      constructor(private key: string) {}
      webhooks = new Real("sk_test_x").webhooks;
      checkout = { sessions: { list: async () => ({ data: [] }), create: async () => (state.keys.push(this.key), { url: "https://checkout.stripe.test/pay" }) } };
      subscriptions = {
        retrieve: async (id: string) => ({ id, status: "active", customer: "cus_1", cancel_at: null, cancel_at_period_end: false, metadata: { product: "hiring_emails", account: who }, items: { data: [{ current_period_end: Math.floor(Date.now() / 1000) + 30 * 86_400, price: { recurring: { interval_count: 1 } } }] } }),
      };
    },
  };
});
// Its own record, so a key saved in the demo's admin page is never touched.
vi.mock("@/models/PaymentSettings", async (original) => {
  const { PaymentSettings } = await original<typeof import("@/models/PaymentSettings")>();
  const { default: mongoose } = await import("mongoose");
  return { PaymentSettings: mongoose.models.PaymentSettingsTest || mongoose.model("PaymentSettingsTest", PaymentSettings.schema, "payment_settings_test") };
});
vi.mock("@/lib/demo-db", () => ({ usingDemoDatabase: () => false }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("next-auth", () => ({ getServerSession: async () => (state.email ? { user: { email: state.email } } : null) }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => state.admin }));

const LIVE = "sk_live_madeupkey0001", NEXT = "sk_live_madeupkey0002", HOOK = "whsec_madeupsecret01";
const req = (path: string, body: unknown, headers = {}) => new Request(`https://www.example.test${path}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers });

describe.skipIf(!enabled)("the admin page's keys on the live site", () => {
  let admin: typeof import("@/app/api/admin/payments/route"), checkout: (r: Request) => Promise<Response>, webhook: (r: Request) => Promise<Response>;
  let access: typeof import("@/lib/email-subscriptions").emailsAccess;
  const asAdmin = async (body: object) => {
    state.admin = true;
    const res = await admin.POST(req("/api/admin/payments", body));
    state.admin = false;
    return res;
  };

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    // Nothing in Vercel but the sign-in secret.
    for (const name of ["STRIPE_SECRET_KEY", "STRIPE_TEST_SECRET_KEY", "STRIPE_EMAILS_WEBHOOK_SECRET", "HIRING_EMAILS_ON_SALE"]) vi.stubEnv(name, "");
    vi.stubEnv("NEXTAUTH_SECRET", "for-this-test");
    admin = await import("@/app/api/admin/payments/route");
    checkout = (await import("@/app/api/emails/checkout/route")).POST;
    webhook = (await import("@/app/api/emails/webhook/route")).POST;
    access = (await import("@/lib/email-subscriptions")).emailsAccess;
    await mongoose.connect(process.env.MONGODB_URI!);
    await mongoose.connection.collection("payment_settings_test").deleteMany({});
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await mongoose.connection.collection("payment_settings_test").deleteMany({});
    await mongoose.connection.collection("email_subscriptions").deleteMany({ account: who });
    await mongoose.disconnect();
  });

  it("opens, sells, changes keys and closes without a new deploy", async () => {
    state.email = who;
    expect((await access()).state).toBe("hidden");

    expect((await asAdmin({ secretKey: "sk_test_madeupkey0001" })).status).toBe(400);
    expect((await asAdmin({ secretKey: LIVE, webhookSecret: HOOK, source: "admin" })).status).toBe(200);
    expect((await access()).state).toBe("hidden");
    expect((await asAdmin({ onSale: true })).status).toBe(200);
    expect((await access()).state).toBe("none");

    expect(await (await checkout(req("/api/emails/checkout", { plan: "month" }))).json()).toEqual({ url: "https://checkout.stripe.test/pay" });
    await asAdmin({ secretKey: NEXT });
    await checkout(req("/api/emails/checkout", { plan: "month" }));
    expect(state.keys).toEqual([LIVE, NEXT]);

    // Stripe's notice is checked with the secret from the admin page.
    const { default: Stripe } = await vi.importActual<typeof import("stripe")>("stripe");
    const payload = JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.created", data: { object: { id: "sub_1", metadata: { product: "hiring_emails" } } } });
    const signed = (secret: string) => webhook(req("/api/emails/webhook", payload, { "stripe-signature": new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload, secret }) }));
    expect((await signed("whsec_someoneelse00")).status).toBe(400);
    expect((await access()).state).toBe("none");
    expect((await signed(HOOK)).status).toBe(200);
    expect((await access()).state).toBe("open");

    await asAdmin({ onSale: false });
    expect((await access()).state).toBe("hidden");
  });
});
