import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ demo: false, admin: false, email: null as string | null, saved: null as object | null, settings: null as object | null }));
vi.mock("@/lib/demo-db", () => ({ usingDemoDatabase: () => state.demo }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => state.admin }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/mongodb", () => ({ connectDB: async () => {} }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("next-auth", () => ({ getServerSession: async () => (state.email ? { user: { email: state.email } } : null) }));
vi.mock("@/models/PaymentSettings", () => ({ PaymentSettings: { findById: () => ({ lean: async () => state.settings }) } }));
vi.mock("@/models/EmailSubscription", () => ({ EmailSubscription: { findOne: () => ({ select: () => ({ lean: async () => state.saved }) }) } }));

const { emailsAccess, emailsAccount, emailsStripe, planState } = await import("@/lib/email-subscriptions");
const { POST: checkout } = await import("@/app/api/emails/checkout/route");
const { POST: portal } = await import("@/app/api/emails/portal/route");
const { POST: webhook } = await import("@/app/api/emails/webhook/route");

const DAY = 86_400_000;
const plan = (over = {}) => ({ plan: "month" as const, status: "active" as const, paidUntil: new Date(Date.now() + 10 * DAY), endsAt: null, customerId: "cus_1", subscriptionId: "sub_1", ...over });
const post = (body: object) => new Request("https://example.test/api/emails/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => Object.assign(state, { demo: false, admin: false, email: null, saved: null, settings: null }));
afterEach(() => vi.unstubAllEnvs());

describe("who sees the hiring emails", () => {
  it("nobody but the admin before they're on sale", async () => {
    Object.assign(state, { email: "a@example.com", saved: plan() });
    expect((await emailsAccess()).state).toBe("hidden");
    expect((await checkout(post({ plan: "month" }))).status).toBe(404);
    state.admin = true;
    expect((await emailsAccess()).state).toBe("open");
  });
  it("only people with a plan once they are", async () => {
    vi.stubEnv("HIRING_EMAILS_ON_SALE", "1");
    expect((await emailsAccess()).state).toBe("none");
    state.email = "a@example.com";
    expect((await emailsAccess()).state).toBe("none");
    state.saved = plan();
    expect((await emailsAccess()).state).toBe("open");
  });
  it("knows the same person however they sign in", async () => {
    state.email = " Jane@Example.com ";
    expect(await emailsAccount()).toBe("jane@example.com");
  });
  it("closes when the plan runs out, ends or isn't paid", () => {
    expect(planState(plan({ paidUntil: new Date(Date.now() - DAY) }))).toBe("open");
    expect(planState(plan({ paidUntil: new Date(Date.now() - 4 * DAY) }))).toBe("none");
    expect(planState(plan({ status: "ended" }))).toBe("none");
    expect(planState(plan({ status: "unpaid" }))).toBe("unpaid");
    expect(planState(null)).toBe("none");
  });
});

describe("paying", () => {
  it("only uses a test key in the demo, and only a live one on the live site", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x");
    expect(await emailsStripe()).not.toBeNull();
    state.demo = true;
    expect(await emailsStripe()).toBeNull();
    vi.stubEnv("STRIPE_TEST_SECRET_KEY", "sk_live_x");
    expect(await emailsStripe()).toBeNull();
    vi.stubEnv("STRIPE_TEST_SECRET_KEY", "sk_test_x");
    expect(await emailsStripe()).not.toBeNull();
    state.demo = false;
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    expect(await emailsStripe()).toBeNull();
  });
  it("needs a sign-in and a real plan", async () => {
    vi.stubEnv("HIRING_EMAILS_ON_SALE", "1");
    expect((await checkout(post({ plan: "month" }))).status).toBe(401);
    expect((await portal(post({}))).status).toBe(401);
    state.email = "a@example.com";
    expect((await checkout(post({ plan: "free" }))).status).toBe(400);
  });
  it("doesn't hand out plans on the live site when Stripe isn't set up", async () => {
    vi.stubEnv("HIRING_EMAILS_ON_SALE", "1");
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    vi.stubEnv("BYPASS_STRIPE", "true");
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.email = "a@example.com";
    expect((await checkout(post({ plan: "month" }))).status).toBe(502);
  });
  it("refuses notices that Stripe didn't sign", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_x");
    vi.stubEnv("STRIPE_EMAILS_WEBHOOK_SECRET", "whsec_x");
    expect((await webhook(post({ type: "customer.subscription.updated" }))).status).toBe(400);
  });
});
