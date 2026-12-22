import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Doc = Record<string, unknown> | null;
const state = vi.hoisted(() => ({ demo: false, admin: true, doc: null as Doc, stripe: "ok" as "ok" | "refused", emails: true }));
vi.mock("@/models/HiringInbox", () => ({ HiringInbox: { exists: async () => state.emails } }));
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

const { decrypt, encrypt, paymentConfig, savePaymentSettings } = await import("@/lib/payment-settings");
const { GET, POST } = await import("@/app/api/admin/payments/route");
const LIVE = "sk_live_abcdefghij1234", TEST = "sk_test_abcdefghij5678", HOOK = "whsec_abcdefghij9999";
const post = (body: unknown) => POST(new Request("https://example.test", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => {
  Object.assign(state, { demo: false, admin: true, doc: null, stripe: "ok", emails: true });
  vi.stubEnv("NEXTAUTH_SECRET", "one");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_fromvercel");
  vi.stubEnv("STRIPE_TEST_SECRET_KEY", "");
  vi.stubEnv("STRIPE_EMAILS_WEBHOOK_SECRET", "whsec_fromvercel");
  vi.stubEnv("HIRING_EMAILS_ON_SALE", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("payment settings", () => {
  it("come from Vercel until the admin picks the admin page, and can go back", async () => {
    expect(await paymentConfig()).toEqual({ secretKey: "sk_live_fromvercel", webhookSecret: "whsec_fromvercel", onSale: false });
    expect(await savePaymentSettings({ secretKey: LIVE, webhookSecret: HOOK, onSale: true })).toBe("");
    expect((await paymentConfig()).secretKey).toBe("sk_live_fromvercel");
    expect(await savePaymentSettings({ source: "admin" })).toBe("");
    expect(await paymentConfig()).toEqual({ secretKey: LIVE, webhookSecret: HOOK, onSale: true });
    expect(await savePaymentSettings({ source: "vercel" })).toBe("");
    expect((await paymentConfig()).onSale).toBe(false);
  });
  it("are only for the admin", async () => {
    state.admin = false;
    expect((await GET()).status).toBe(401);
    expect((await post({ secretKey: LIVE })).status).toBe(401);
    expect(state.doc).toBeNull();
  });
  it("never send a secret back, and save it encrypted", async () => {
    const res = await post({ secretKey: LIVE, webhookSecret: HOOK });
    const texts = [await res.text(), await (await GET()).text(), JSON.stringify(state.doc)];
    for (const t of texts) for (const secret of [LIVE, HOOK, "fromvercel", "abcdefghij"]) expect(t).not.toContain(secret);
    expect(JSON.parse(texts[1]).admin).toEqual({ key: { kind: "live", end: "1234", right: true }, webhook: true, onSale: false });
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
    expect(await savePaymentSettings({ secretKey: TEST, source: "admin" })).toBe("");
    expect((await paymentConfig()).secretKey).toBe(TEST);
  });
  it("refuse what isn't a key, or what Stripe doesn't accept", async () => {
    expect(await savePaymentSettings({ secretKey: "pk_live_abcdefghij" })).toMatch(/isn't a Stripe secret key/);
    expect(await savePaymentSettings({ webhookSecret: "hello" })).toMatch(/whsec_/);
    state.stripe = "refused";
    expect(await savePaymentSettings({ secretKey: LIVE })).toMatch(/refused/);
    expect(state.doc).toBeNull();
  });
  it("can't sell or switch over half set up", async () => {
    expect(await savePaymentSettings({ source: "admin" })).toMatch(/key here first/);
    expect(await savePaymentSettings({ secretKey: LIVE, onSale: true })).toMatch(/both/);
    // Saving one secret later keeps the other.
    await savePaymentSettings({ secretKey: LIVE });
    await savePaymentSettings({ webhookSecret: HOOK });
    expect(await savePaymentSettings({ onSale: true, source: "admin" })).toBe("");
    expect((await paymentConfig()).secretKey).toBe(LIVE);
  });
  it("can't sell an empty list", async () => {
    state.emails = false;
    expect(await savePaymentSettings({ secretKey: LIVE, webhookSecret: HOOK, onSale: true })).toMatch(/no hiring emails/);
    expect(state.doc).toBeNull();
  });
});
