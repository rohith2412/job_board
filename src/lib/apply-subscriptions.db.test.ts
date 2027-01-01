import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

// Auto apply: who may send how many, and buying, renewing and cancelling Premium, in the demo database (node scripts/test-demo.mjs). Stripe is a stand-in that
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
      subscriptions = { retrieve: async (id: string) => fake.subs[id], cancel: async (id: string, how?: object) => void Object.assign(fake.subs[id] as object, { status: "canceled", how }) };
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
const visitor = vi.hoisted(() => ({ user: null as null | { email: string; google?: boolean } }));
vi.mock("next-auth", () => ({ getServerSession: async () => visitor.user && { user: visitor.user } }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => false }));

const DAY = 86_400;
const now = Math.floor(Date.now() / 1000);
const HOST = "jobs.ashbyhq.com";
const B1 = "browser-one-0000000000", B2 = "browser-two-0000000000";

describe.skipIf(!enabled)("auto apply in the demo database", () => {
  let lib: typeof import("@/lib/apply-subscriptions");
  const routes = {} as Record<"access" | "start" | "pass" | "result" | "checkout" | "webhook", (r: Request) => Promise<Response>>;
  let who = "", n = 0;
  const post = async (name: keyof typeof routes, body: object) => (await routes[name](new Request("https://example.test/x", { method: "POST", body: JSON.stringify(body) }))).json();
  const access = async () => (await routes.access(new Request("https://example.test/x"))).json();
  const send = async (browser = B1, result = "sent") => {
    const answer = await post("pass", { browser, host: HOST });
    if (answer.pass) await post("result", { pass: answer.pass, result });
    return answer.no ?? "ok";
  };
  const notice = async (over = {}) => {
    const sub = { id: `sub_${who}`, status: "active", customer: "cus_1", cancel_at: null, cancel_at_period_end: false, metadata: { product: "auto_apply", account: who }, items: { data: [{ current_period_end: now + 30 * DAY, price: { recurring: { interval: "month", interval_count: 1 } } }] }, ...over };
    fake.subs[sub.id] = sub;
    const { default: Stripe } = await vi.importActual<typeof import("stripe")>("stripe");
    const payload = JSON.stringify({ id: "evt_1", object: "event", type: "customer.subscription.updated", data: { object: sub } });
    const signature = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload, secret: "whsec_test" });
    return routes.webhook(new Request("https://example.test/api/emails/webhook", { method: "POST", body: payload, headers: { "stripe-signature": signature } }));
  };

  beforeAll(async () => {
    const db = new URL(process.env.MONGODB_URI!).pathname.replace(/^\//, "");
    if (!db.endsWith("_demo")) throw new Error(`Refusing to run against "${db}": only a *_demo database.`);
    vi.stubEnv("NEXTAUTH_SECRET", "for-this-test");
    lib = await import("@/lib/apply-subscriptions");
    routes.access = (await import("@/app/api/auto-apply/access/route")).GET;
    routes.start = (await import("@/app/api/auto-apply/start/route")).POST;
    routes.pass = (await import("@/app/api/auto-apply/pass/route")).POST;
    routes.result = (await import("@/app/api/auto-apply/result/route")).POST;
    routes.checkout = (await import("@/app/api/auto-apply/checkout/route")).POST;
    routes.webhook = (await import("@/app/api/emails/webhook/route")).POST;
    await mongoose.connect(process.env.MONGODB_URI!);
    const { encrypt } = await import("@/lib/secret-box"), { PaymentSettings } = await import("@/models/PaymentSettings");
    await PaymentSettings.updateOne({ _id: "hiring_emails" }, { $set: { secretKey: encrypt("secretKey", "sk_test_x"), webhookSecret: encrypt("webhookSecret", "whsec_test") } }, { upsert: true });
  });
  beforeEach(() => {
    who = `${RUN}-${++n}@example.com`;
    visitor.user = { email: who, google: true };
    fake.created.length = 0;
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    const db = mongoose.connection;
    for (const name of ["apply_usage", "apply_subscriptions", "email_subscriptions"]) await db.collection(name).deleteMany({ account: { $regex: `^${RUN}-` } });
    await db.collection("payment_settings_test").deleteMany({});
    await mongoose.disconnect();
  });

  it("is only for people signed in with Google", async () => {
    for (const user of [null, { email: who }, { email: who, google: false }]) {
      visitor.user = user;
      expect(await access()).toMatchObject({ google: false, signedIn: user !== null, tier: "free" });
      expect((await post("start", { browser: B1 })).error).toMatch(/Google/);
      expect(await post("pass", { browser: B1, host: HOST })).toEqual({ no: "signin" });
      expect((await post("checkout", { plan: "month" })).error).toMatch(/Google/);
    }
  });

  it("sends three a day for free, on the easy sites only, and failures don't count", async () => {
    const browser = `${B1}-free`;
    expect(await post("start", { browser })).toMatchObject({ tier: "free", left: 3, no: null });
    expect(await post("pass", { browser, host: "careers.example.com" })).toEqual({ no: "site" });
    expect([await send(browser, "failed"), await send(browser), await send(browser), await send(browser), await send(browser)]).toEqual(["ok", "ok", "ok", "ok", "limit"]);
    expect((await access()).left).toBe(0);
    // Another account in the same browser doesn't get three more.
    visitor.user = { email: `${RUN}-friend@example.com`, google: true };
    expect((await post("start", { browser })).no).toBe("shared");
  });

  it("never gives out more than the limit when asked all at once", async () => {
    await post("start", { browser: `${B1}-many` });
    const answers = await Promise.all(Array.from({ length: 4 }, () => post("pass", { browser: `${B1}-many`, host: HOST }).catch(() => ({ no: "busy" }))));
    expect(answers.filter((a) => a.pass).length).toBeLessThanOrEqual(3);
  });

  it("turns Premium on from Stripe's notice, in one browser at a time, and off when it ends", async () => {
    expect((await post("checkout", { plan: "month" })).url).toBe("https://checkout.stripe.test/pay");
    expect(fake.created[0]).toMatchObject({ metadata: { product: "auto_apply", account: who }, line_items: [{ price_data: { unit_amount: 1200, recurring: { interval: "month" } } }] });
    expect((await notice()).status).toBe(200);
    expect(await post("start", { browser: B1 })).toMatchObject({ tier: "premium", left: 50, monthLeft: 1000 });
    expect(await post("pass", { browser: B1, host: "careers.example.com" })).toHaveProperty("pass");
    await post("start", { browser: B2 });
    expect([await send(B1), await send(B2)]).toEqual(["elsewhere", "ok"]);
    await notice({ status: "past_due" });
    expect(await access()).toMatchObject({ tier: "free", unpaid: true });
    await notice({ status: "canceled" });
    expect(await access()).toMatchObject({ tier: "free", unpaid: false });
    // The hiring emails aren't opened by it.
    const { EmailSubscription } = await import("@/models/EmailSubscription");
    expect(await EmailSubscription.exists({ account: who })).toBeNull();
  });

  it("sells a year for $99", async () => {
    await post("checkout", { plan: "year" });
    expect(fake.created[0]).toMatchObject({ line_items: [{ price_data: { unit_amount: 9900, recurring: { interval: "year" } } }] });
    expect((await post("checkout", { plan: "quarter" })).error).toBe("Pick a plan");
    expect((await access()).prices).toBe("$12 a month or $99 a year");
  });

  it("opens both for one payment, in place of a plan for one of them", async () => {
    const { startBundleCheckout } = await import("@/lib/bundle-subscriptions");
    const { emailsAccess } = await import("@/lib/email-subscriptions");
    await notice(); // auto apply by itself, by the month
    const old = fake.subs[`sub_${who}`] as { status: string };
    await startBundleCheckout(who, "all-year", "https://example.test");
    expect(fake.created[0]).toMatchObject({ customer: "cus_1", metadata: { product: "everything", account: who }, line_items: [{ price_data: { unit_amount: 14900, recurring: { interval: "year" } } }] });
    const both = { id: `sub_all_${who}`, metadata: { product: "everything", account: who }, items: { data: [{ current_period_end: now + 365 * DAY, price: { recurring: { interval: "year", interval_count: 1 } } }] } };
    expect((await notice(both)).status).toBe(200);
    expect(old).toMatchObject({ status: "canceled", how: { prorate: true } });
    expect((await lib.applyAccess()).plan?.plan).toBe("all-year");
    expect(await emailsAccess()).toMatchObject({ state: "open", plan: { plan: "all-year" } });
    // News that the old one ended changes nothing.
    await notice({ status: "canceled" });
    expect((await access()).tier).toBe("premium");
    await startBundleCheckout(who, "all-month", "https://example.test");
    expect(fake.created).toHaveLength(1);
    await notice({ ...both, status: "canceled" });
    expect((await access()).tier).toBe("free");
    expect((await emailsAccess()).state).not.toBe("open");
  });

  it("only turns on for the account that paid, and is stopped when the account is deleted", async () => {
    fake.sessions.cs_1 = { payment_status: "paid", subscription: { id: "sub_x", status: "active", customer: "cus_2", metadata: { product: "auto_apply", account: who }, items: { data: [{ current_period_end: now + 365 * DAY, price: { recurring: { interval: "year", interval_count: 1 } } }] } } };
    fake.subs.sub_x = { ...(fake.sessions.cs_1 as { subscription: object }).subscription };
    expect(await lib.finishApplyCheckout("other@example.com", "cs_1")).toBe(false);
    expect(await lib.finishApplyCheckout(who, "cs_1")).toBe(true);
    expect((await access()).tier).toBe("premium");
    expect((await lib.applyAccess()).plan?.plan).toBe("year");
    await lib.forgetApply(who);
    expect(fake.subs.sub_x).toMatchObject({ status: "canceled" });
    expect((await access()).tier).toBe("free");
  });
});
