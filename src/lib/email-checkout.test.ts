import { afterEach, beforeEach, expect, it, vi } from "vitest";

// Which Stripe product a plan is sold as. Stripe is a stand-in: nothing here reaches it.
type Price = { product?: string; product_data?: { name: string }; unit_amount: number };
const fake = vi.hoisted(() => ({ demo: false, key: "", problem: null as Error | null, prices: [] as object[] }));
vi.mock("stripe", async (original) => {
  const Real = (await original<typeof import("stripe")>()).default;
  return {
    default: class {
      static errors = Real.errors;
      checkout = {
        sessions: {
          create: async (p: { line_items: { price_data: Price }[] }) => {
            fake.prices.push(p.line_items[0].price_data);
            if (fake.problem && p.line_items[0].price_data.product) throw fake.problem;
            return { url: "https://checkout.stripe.test/pay" };
          },
        },
      };
    },
  };
});
vi.mock("next-auth", () => ({ getServerSession: async () => null }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/admin-auth", () => ({ isAdmin: async () => false }));
vi.mock("@/lib/mongodb", () => ({ connectDB: async () => {} }));
vi.mock("@/lib/demo-db", () => ({ usingDemoDatabase: () => fake.demo }));
vi.mock("@/lib/payment-settings", () => ({ paymentConfig: async () => ({ secretKey: fake.key, webhookSecret: "", onSale: true }) }));
vi.mock("@/models/ApplySubscription", () => ({ ApplySubscription: { findOne: () => ({ select: () => ({ lean: async () => null }) }) } }));
vi.mock("@/models/EmailSubscription", () => ({ EmailSubscription: { findOne: () => ({ select: () => ({ lean: async () => null }) }) } }));

const { default: Stripe } = await import("stripe");
const { startCheckout } = await import("@/lib/email-subscriptions");
const { EMAIL_PLANS } = await import("@/lib/email-plans");
const buy = (plan: string) => startCheckout("a@example.com", plan, "https://example.test");
const refused = (message: string, param: string) => new Stripe.errors.StripeInvalidRequestError({ type: "invalid_request_error", message, param } as never);

beforeEach(() => {
  Object.assign(fake, { demo: false, key: "made-up", problem: null, prices: [] });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

it("the live site sells each plan as its own product, at the price on the page", async () => {
  for (const p of EMAIL_PLANS) await buy(p.id);
  expect(fake.prices).toEqual(EMAIL_PLANS.map((p) => expect.objectContaining({ product: p.product, unit_amount: p.price * 100 })));
  expect(new Set(EMAIL_PLANS.map((p) => p.product)).size).toBe(EMAIL_PLANS.length);
});
it("an archived or missing product doesn't stop anyone paying", async () => {
  fake.problem = refused("No such product: 'prod_x'", "line_items[0][price_data][product]");
  expect(await buy("month")).toBe("https://checkout.stripe.test/pay");
  expect(fake.prices[1]).toMatchObject({ product_data: { name: "Reblet hiring emails, 1 month" }, unit_amount: 900 });
});
it("any other problem is still a problem", async () => {
  fake.problem = refused("Invalid email address", "customer_email");
  await expect(buy("month")).rejects.toThrow("Invalid email");
  expect(fake.prices).toHaveLength(1);
});
it("the demo's test account doesn't have those products", async () => {
  fake.demo = true;
  await buy("quarter");
  expect(fake.prices).toEqual([expect.not.objectContaining({ product: expect.anything() })]);
});
