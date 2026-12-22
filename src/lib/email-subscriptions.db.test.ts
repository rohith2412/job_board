import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

// Buying, renewing and cancelling, saved in the demo database (node scripts/test-demo.mjs). Stripe is a stand-in that
// answers from `fake`; only its signature check is the real one.
const enabled = process.env.DEMO_DB_TESTS === "1";
const RUN = `t${Date.now().toString(36)}`;
const fake = vi.hoisted(() => ({ subs: {} as Record<string, unknown>, sessions: {} as Record<string, unknown>, created: [] as Record<string, unknown>[] }));
vi.mock("stripe", async (original) => {
  const Real = (await original<typeof import("stripe")>()).default;
  return {
    default: class {
      static errors = Real.errors;
      webhooks = new Real("sk_test_x").webhooks;
      subscriptions = { retrieve: async (id: string) => fake.subs[id], cancel: async (id: string) => void Object.assign(fake.subs[id] as object, { status: "canceled" }) };
      checkout = { sessions: { create: async (p: Record<string, unknown>) => (fake.created.push(p), { url: "https://checkout.stripe.test/pay" }), retrieve: async (id: string) => fake.sessions[id] } };
      billingPortal = { sessions: { create: async (p: { customer: string }) => ({ url: `https://billing.stripe.test/${p.customer}` }) } };
    },
  };
});
// Its own record, so a key saved in the demo's admin page is never touched.
vi.mock("@/models/PaymentSettings", async (original) => {
  const { PaymentSettings } = await original<typeof import("@/models/PaymentSettings")>();
  const { default: mongoose } = await import("mongoose");
  return { PaymentSettings: mongoose.models.PaymentSettingsTest || mongoose.model("PaymentSettingsTest", PaymentSettings.schema, "payment_settings_test") };
});
vi.mock("next-auth", () => ({ getServerSession: async () => null }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => false }));

const DAY = 86_400;
const now = Math.floor(Date.now() / 1000);
const sub = (account: string, id: string, over = {}) =>
  (fake.subs[id] = { id, status: "active", customer: "cus_1", cancel_at: null, cancel_at_period_end: false, metadata: { product: "hiring_emails", account }, items: { data: [{ current_period_end: now + 90 * DAY, price: { recurring: { interval_count: 3 } } }] }, ...over }) as never;

describe.skipIf(!enabled)("hiring emails plans in the demo database", () => {
  let lib: typeof import("@/lib/email-subscriptions"), Model: typeof import("@/models/EmailSubscription").EmailSubscription;
  let webhook: (r: Request) => Promise<Response>;
  let who = "", n = 0;
  const saved = () => Model.findOne({ account: who }).lean();
  const state = async () => lib.planState((await saved()) as never);
  const notice = async (type: string, object: unknown) => {
    const { default: Stripe } = await vi.importActual<typeof import("stripe")>("stripe");
    const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
    const signature = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload, secret: "whsec_test" });
    return webhook(new Request("https://example.test/api/emails/webhook", { method: "POST", body: payload, headers: { "stripe-signature": signature } }));
  };

  const saveKey = async (key: string) => {
    const { encrypt } = await import("@/lib/secret-box"), { PaymentSettings } = await import("@/models/PaymentSettings");
    await PaymentSettings.updateOne({ _id: "hiring_emails" }, { $set: { secretKey: encrypt("secretKey", key), webhookSecret: encrypt("webhookSecret", "whsec_test") } }, { upsert: true });
  };

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    vi.stubEnv("NEXTAUTH_SECRET", "for-this-test");
    lib = await import("@/lib/email-subscriptions");
    Model = (await import("@/models/EmailSubscription")).EmailSubscription;
    webhook = (await import("@/app/api/emails/webhook/route")).POST;
    await mongoose.connect(process.env.MONGODB_URI!);
    await saveKey("sk_test_x");
  });
  beforeEach(() => {
    who = `${RUN}-${++n}@example.com`;
    fake.created.length = 0;
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await Model.deleteMany({ account: { $regex: `^${RUN}-` } });
    await mongoose.connection.collection("payment_settings_test").deleteMany({});
    await mongoose.disconnect();
  });

  it("asks Stripe for the right price, and doesn't set off the job alerts", async () => {
    expect(await lib.startCheckout(who, "quarter", "https://example.test")).toBe("https://checkout.stripe.test/pay");
    const [c] = fake.created as [{ line_items: { price_data: object }[]; metadata: object; customer_email: string }];
    expect(c.line_items[0].price_data).toMatchObject({ currency: "usd", unit_amount: 1900, recurring: { interval: "month", interval_count: 3 } });
    expect(c.metadata).toEqual({ product: "hiring_emails", account: who });
    expect(c.customer_email).toBe(who);
    expect(await saved()).toBeNull();
  });
  it("opens the list after paying, but only for the account that paid", async () => {
    fake.sessions.cs_ok = { payment_status: "paid", subscription: sub(who, `sub_${who}`) };
    expect(await lib.finishCheckout("someone-else@example.com", "cs_ok")).toBe(false);
    expect(await state()).toBe("none");
    expect(await lib.finishCheckout(who, "cs_ok")).toBe(true);
    expect(await state()).toBe("open");
    expect(await saved()).toMatchObject({ plan: "quarter", endsAt: null });
    // Paying again isn't possible while it's open.
    expect(await lib.startCheckout(who, "month", "https://example.test")).toBe("/emails");
    expect(fake.created).toHaveLength(0);
  });
  it("doesn't open it for an unpaid checkout", async () => {
    fake.sessions.cs_unpaid = { payment_status: "unpaid", subscription: sub(who, "sub_u") };
    expect(await lib.finishCheckout(who, "cs_unpaid")).toBe(false);
    expect(await saved()).toBeNull();
  });
  it("follows Stripe: paid, cancelled for later, card refused, over", async () => {
    const id = `sub_${n}`;
    const s = sub(who, id);
    expect((await notice("checkout.session.completed", { metadata: { product: "hiring_emails" }, subscription: id })).status).toBe(200);
    expect(await state()).toBe("open");
    // The same notice twice changes nothing.
    await notice("customer.subscription.created", s);
    expect(await Model.countDocuments({ account: who })).toBe(1);

    sub(who, id, { cancel_at_period_end: true });
    await notice("customer.subscription.updated", s);
    expect(await state()).toBe("open");
    expect((await saved())!.endsAt).toEqual(new Date((now + 90 * DAY) * 1000));

    sub(who, id, { status: "past_due" });
    await notice("customer.subscription.updated", s);
    expect(await state()).toBe("unpaid");
    expect(await lib.startCheckout(who, "month", "https://example.test")).toBe("https://billing.stripe.test/cus_1");

    sub(who, id, { status: "canceled" });
    // An old notice arriving late says "active", but Stripe says it's over.
    await notice("customer.subscription.updated", s);
    expect(await state()).toBe("none");
  });
  it("shows a cancelled plan as cancelled on the way back from Stripe", async () => {
    await lib.saveSubscription(sub(who, `sub_c${n}`));
    sub(who, `sub_c${n}`, { cancel_at: now + 5 * DAY });
    await lib.refreshPlan(who);
    expect((await saved())!.endsAt).toEqual(new Date((now + 5 * DAY) * 1000));
  });
  it("keeps a new plan open when the old one's ending arrives late", async () => {
    await lib.saveSubscription(sub(who, `new_${n}`));
    await lib.saveSubscription(sub(who, `old_${n}`, { status: "canceled" }));
    expect(await state()).toBe("open");
  });
  it("stops charging when the account is deleted", async () => {
    await lib.cancelPlan(who); // no plan: nothing to do
    const s = sub(who, `sub_d${n}`) as { status: string };
    await lib.saveSubscription(s as never);
    await lib.cancelPlan(who);
    expect(s.status).toBe("canceled");
    expect(await state()).toBe("none");
  });
  it("ignores the site's other payments", async () => {
    const other = { id: "sub_alerts", metadata: { userId: "123" } };
    expect((await notice("customer.subscription.updated", other)).status).toBe(200);
    expect((await notice("checkout.session.completed", { metadata: { userId: "123" }, subscription: "sub_alerts" })).status).toBe(200);
    expect(await lib.saveSubscription(sub(who, "sub_x", { metadata: { account: who } }))).toBeNull();
    expect(await saved()).toBeNull();
  });
  it("only pretends in the demo when the key is live", async () => {
    await saveKey("sk_live_x");
    expect(await lib.startCheckout(who, "month", "https://example.test")).toBe("/emails?welcome=1");
    expect(fake.created).toHaveLength(0);
    expect(await state()).toBe("open");
    expect(await lib.openPortal(who, "https://example.test")).toBe("/pricing");
    expect(await state()).toBe("none");
  });
});
