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
const { encrypt } = await import("@/lib/secret-box");
const { GET: access } = await import("@/app/api/emails/access/route");
const { POST: checkout } = await import("@/app/api/emails/checkout/route");
const { POST: portal } = await import("@/app/api/emails/portal/route");
const { GET: comeBack, POST: checkPayment } = await import("@/app/api/emails/return/route");
const { POST: webhook } = await import("@/app/api/emails/webhook/route");

const DAY = 86_400_000;
const plan = (over = {}) => ({ plan: "month" as const, status: "active" as const, paidUntil: new Date(Date.now() + 10 * DAY), endsAt: null, customerId: "cus_1", subscriptionId: "sub_1", ...over });
const post = (body: object) => new Request("https://example.test/api/emails/x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => {
  Object.assign(state, { demo: false, admin: false, email: null, saved: null, settings: null });
  vi.stubEnv("NEXTAUTH_SECRET", "one");
});
afterEach(() => vi.unstubAllEnvs());

describe("who sees the hiring emails", () => {
  it("nobody before they're on sale, except the admin", async () => {
    state.email = "a@example.com";
    expect((await emailsAccess()).state).toBe("hidden");
    expect((await checkout(post({ plan: "month" }))).status).toBe(404);
    state.admin = true;
    expect(await emailsAccess()).toMatchObject({ state: "open", plan: null });
    state.saved = plan();
    expect(await emailsAccess()).toMatchObject({ state: "open", plan: { subscriptionId: "sub_1" } });
  });
  it("the admin skips the paywall on the live site, but not in the demo", async () => {
    Object.assign(state, { email: "a@example.com", admin: true, settings: { onSale: true } });
    expect((await emailsAccess()).state).toBe("open");
    expect(await (await access()).json()).toEqual({ state: "open", manage: false });
    state.demo = true;
    expect((await emailsAccess()).state).toBe("none");
    Object.assign(state, { demo: false, admin: false });
    expect((await emailsAccess()).state).toBe("none");
  });
  it("people who pay keep them when they're taken off sale", async () => {
    Object.assign(state, { email: "a@example.com", saved: plan(), settings: { onSale: false } });
    expect((await emailsAccess()).state).toBe("open");
    state.saved = plan({ status: "ended" });
    expect((await emailsAccess()).state).toBe("hidden");
  });
  it("only people with a plan once they are", async () => {
    state.settings = { onSale: true };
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
    for (const [demo, key, works] of [[false, "sk_live_x", true], [true, "sk_live_x", false], [true, "sk_test_x", true], [false, "sk_test_x", false]] as const) {
      Object.assign(state, { demo, settings: { secretKey: encrypt("secretKey", key) } });
      expect(Boolean(await emailsStripe())).toBe(works);
    }
  });
  it("needs a sign-in and a real plan", async () => {
    state.settings = { onSale: true };
    expect((await checkout(post({ plan: "month" }))).status).toBe(401);
    expect((await portal(post({}))).status).toBe(401);
    state.email = "a@example.com";
    expect((await checkout(post({ plan: "free" }))).status).toBe(400);
  });
  it("doesn't hand out plans on the live site when Stripe isn't set up", async () => {
    state.settings = { onSale: true };
    vi.stubEnv("BYPASS_STRIPE", "true");
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.email = "a@example.com";
    expect((await checkout(post({ plan: "month" }))).status).toBe(502);
  });
  it("comes back from Stripe to the right page", async () => {
    const back = async (query: string) => (await comeBack(new Request(`https://example.test/api/emails/return${query}`))).headers.get("location");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await back("?session_id=cs_1")).toBe("https://example.test/login?callbackUrl=%2Fpricing%3Fchecking%3Dcs_1");
    expect((await checkPayment(post({ session_id: "cs_1" }))).status).toBe(401);
    state.email = "a@example.com";
    expect(await back("?session_id=cs_1")).toBe("https://example.test/pricing?checking=cs_1");
    expect(await back("?session_id=//evil.test")).toBe("https://example.test/pricing");
    expect(await back("")).toBe("https://example.test/emails");
    expect((await checkPayment(post({ session_id: "x" }))).status).toBe(400);
    expect(await (await checkPayment(post({ session_id: "cs_1" }))).json()).toEqual({ open: false });
  });
  it("refuses notices that Stripe didn't sign", async () => {
    state.settings = { secretKey: encrypt("secretKey", "sk_live_x"), webhookSecret: encrypt("webhookSecret", "whsec_x") };
    expect((await webhook(post({ type: "customer.subscription.updated" }))).status).toBe(400);
  });
});
