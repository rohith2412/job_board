import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Doc = Record<string, unknown> | null;
const state = vi.hoisted(() => ({ demo: false, admin: true, doc: null as Doc, stripe: "ok" as "ok" | "refused", emails: true }));
vi.mock("@/models/HiringInbox", () => ({ HiringInbox: { exists: async () => state.emails } }));
vi.mock("@/models/JobContact", () => ({ JobContact: { exists: async () => state.emails } }));
vi.mock("@/lib/demo-db", () => ({ usingDemoDatabase: () => state.demo }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => state.admin }));
vi.mock("@/lib/mongodb", () => ({ connectDB: async () => {} }));
vi.mock("@/models/PaymentSettings", () => ({
  PaymentSettings: { findById: () => ({ lean: async () => state.doc }), updateOne: async (_: unknown, { $set }: { $set: object }) => void (state.doc = { ...state.doc, ...$set }) },
}));
vi.mock("stripe", async (original) => {
  const { errors } = (await original<typeof import("stripe")>()).default;
  return {
    default: class {
      static errors = errors;
      checkout = { sessions: { list: async () => { if (state.stripe === "refused") throw new errors.StripeAuthenticationError({ type: "invalid_request_error", message: "no" } as never); } } };
    },
  };
});

const { paymentConfig, savePaymentSettings } = await import("@/lib/payment-settings");
const { decrypt, encrypt } = await import("@/lib/secret-box");
const { GET, POST } = await import("@/app/api/admin/payments/route");
const LIVE = "sk_live_abcdefghij1234", TEST = "sk_test_abcdefghij5678", HOOK = "whsec_abcdefghij9999";
const post = (body: unknown) => POST(new Request("https://example.test", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  Object.assign(state, { demo: false, admin: true, doc: null, stripe: "ok", emails: true });
  vi.stubEnv("NEXTAUTH_SECRET", "one");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_fromvercel");
});
afterEach(() => vi.unstubAllEnvs());

describe("payment settings", () => {
  it("come only from the admin page, and work as soon as they're saved", async () => {
    expect(await paymentConfig()).toEqual({ secretKey: "", webhookSecret: "", onSale: false, applyOnSale: false });
    expect(await savePaymentSettings({ secretKey: LIVE, webhookSecret: HOOK, onSale: true })).toBe("");
    expect(await paymentConfig()).toEqual({ secretKey: LIVE, webhookSecret: HOOK, onSale: true, applyOnSale: false });
    expect(await savePaymentSettings({ secretKey: "", onSale: false })).toBe("");
    expect(await paymentConfig()).toEqual({ secretKey: "", webhookSecret: HOOK, onSale: false, applyOnSale: false });
  });
  it("still count when they were saved while the page had a Vercel choice", async () => {
    state.doc = { source: "vercel", secretKey: encrypt("secretKey", LIVE), webhookSecret: encrypt("webhookSecret", HOOK), onSale: false };
    expect(await paymentConfig()).toEqual({ secretKey: LIVE, webhookSecret: HOOK, onSale: false, applyOnSale: false });
  });
  it("are only for the admin", async () => {
    state.admin = false;
    expect((await GET()).status).toBe(401);
    expect((await post({ secretKey: LIVE })).status).toBe(401);
    expect(state.doc).toBeNull();
  });
  it("save a secret encrypted, and only send it back when the admin asks to see it", async () => {
    const res = await post({ secretKey: LIVE, webhookSecret: HOOK });
    const texts = [await res.text(), await (await GET()).text(), JSON.stringify(state.doc)];
    for (const t of texts) for (const secret of [LIVE, HOOK, "abcdefghij"]) expect(t).not.toContain(secret);
    expect(JSON.parse(texts[1])).toEqual({ demo: false, key: true, webhook: true, onSale: false, applyOnSale: false });
    expect(await (await post({ show: "secretKey" })).json()).toEqual({ value: LIVE });
    state.admin = false;
    expect(await (await post({ show: "secretKey" })).text()).not.toContain(LIVE);
  });
  it("can't be read with another sign-in secret, or swapped between fields", () => {
    const saved = encrypt("secretKey", LIVE);
    expect(decrypt("secretKey", saved)).toBe(LIVE);
    expect(decrypt("webhookSecret", saved)).toBe("");
    vi.stubEnv("NEXTAUTH_SECRET", "two");
    expect(decrypt("secretKey", saved)).toBe("");
  });
  it("refuse keys of the wrong kind", async () => {
    expect(await savePaymentSettings({ secretKey: TEST })).toMatch(/needs a live key/);
    state.demo = true;
    expect(await savePaymentSettings({ secretKey: LIVE })).toMatch(/only takes a test key/);
    expect(await savePaymentSettings({ secretKey: TEST })).toBe("");
    expect((await paymentConfig()).secretKey).toBe(TEST);
  });
  it("refuse what isn't a key, or what Stripe doesn't accept", async () => {
    expect(await savePaymentSettings({ secretKey: "pk_live_abcdefghij" })).toMatch(/isn't a Stripe secret key/);
    expect(await savePaymentSettings({ webhookSecret: "hello" })).toMatch(/whsec_/);
    state.stripe = "refused";
    expect(await savePaymentSettings({ secretKey: LIVE })).toMatch(/refused/);
    expect(state.doc).toBeNull();
  });
  it("can't sell half set up", async () => {
    expect(await savePaymentSettings({ secretKey: LIVE, onSale: true })).toMatch(/both/);
    // Saving one secret later keeps the other.
    await savePaymentSettings({ secretKey: LIVE });
    await savePaymentSettings({ webhookSecret: HOOK });
    expect(await savePaymentSettings({ onSale: true })).toBe("");
    expect((await paymentConfig()).secretKey).toBe(LIVE);
  });
  it("can't sell an empty list", async () => {
    state.emails = false;
    expect(await savePaymentSettings({ secretKey: LIVE, webhookSecret: HOOK, onSale: true })).toMatch(/no hiring emails/);
    expect(state.doc).toBeNull();
  });
});
