import { connection } from "next/server";
import { getServerSession } from "next-auth";
import Stripe from "stripe";
import { isAdmin } from "@/lib/admin-auth";
import { authOptions } from "@/lib/auth";
import { BUNDLE_PRODUCT, isBundle } from "@/lib/bundle-plans";
import { usingDemoDatabase } from "@/lib/demo-db";
import { EMAIL_PLANS } from "@/lib/email-plans";
import { connectDB } from "@/lib/mongodb";
import { paymentConfig } from "@/lib/payment-settings";
import { ApplySubscription } from "@/models/ApplySubscription";
import { EmailSubscription, type IEmailSubscription } from "@/models/EmailSubscription";

// Plans for the hiring emails: who may see the list, and buying, renewing and cancelling through Stripe.
// The keys come from the admin page (payment-settings.ts).

// Marks our checkouts and subscriptions in Stripe. Never put a `userId` beside it on a checkout: the job alerts'
// webhook gives an alerts subscription to any checkout that has one.
const PRODUCT = "hiring_emails";
// A renewal reaches us moments after it's charged; Stripe keeps retrying for three days if we were down.
const GRACE_MS = 3 * 86_400_000;

// Stripe, or null when there is no key of the right kind: a test one in the demo, a live one on the live site.
export async function emailsStripe(): Promise<Stripe | null> {
  const { secretKey } = await paymentConfig();
  return secretKey ? new Stripe(secretKey) : null;
}

// In the demo without a test key, buying is pretend: the plan is saved in the demo database and nothing is charged.
export const pretendPayments = async () => usingDemoDatabase() && !(await emailsStripe());

const DEMO_VISITOR = "demo-visitor";
// The signed-in account, or null. In the demo someone signed out can try it too.
export async function emailsAccount(): Promise<string | null> {
  const email = (await getServerSession(authOptions))?.user?.email?.trim().toLowerCase();
  return email || (usingDemoDatabase() ? DEMO_VISITOR : null);
}

type Saved = Pick<IEmailSubscription, "plan" | "status" | "paidUntil" | "endsAt" | "customerId" | "subscriptionId">;
// "unpaid" is a renewal that failed: they need another card, not another plan.
export function planState(s: Pick<Saved, "status" | "paidUntil"> | null, now = Date.now()): "open" | "unpaid" | "none" {
  if (!s || s.status === "ended") return "none";
  if (s.status === "unpaid") return "unpaid";
  return s.paidUntil.getTime() + GRACE_MS > now ? "open" : "none";
}

async function savedPlan(account: string): Promise<Saved | null> {
  await connectDB();
  return EmailSubscription.findOne({ account }).select("-_id plan status paidUntil endsAt customerId subscriptionId").lean<Saved>();
}

export type Access = { state: "hidden" | "none" | "unpaid" | "open"; plan: Saved | null; signedIn: boolean };
// What the visitor may see: the paywall, or the list if they have a plan. The admin gets the list without one on the live
// site, on sale or not (`plan` is then null); in the demo they get the paywall like everyone, to try it. Before the
// emails are on sale nobody else sees anything. Taking them off sale only stops new plans: people who pay keep the list.
export async function emailsAccess(): Promise<Access> {
  await connection(); // depends on who asks and on today's date, so never part of a prerendered page
  const account = await emailsAccount();
  const plan = account ? await savedPlan(account) : null;
  const state = planState(plan), signedIn = Boolean(account) && account !== DEMO_VISITOR;
  if (state !== "open" && !usingDemoDatabase()) {
    if (await isAdmin()) return { state: "open", plan: null, signedIn };
    if (state === "none" && !(await paymentConfig()).onSale) return { state: "hidden", plan: null, signedIn };
  }
  return { state, plan, signedIn };
}

// ---- Buying and managing ----

// One Stripe customer for everything a person buys, so their receipts and any money left over stay together.
export async function stripeCustomer(account: string): Promise<string | undefined> {
  await connectDB();
  for (const Model of [EmailSubscription, ApplySubscription]) {
    const saved = await Model.findOne({ account }).select("customerId").lean<{ customerId: string }>();
    if (saved?.customerId.startsWith("cus_")) return saved.customerId;
  }
}

// Saves a plan that covers both the emails and auto apply.
const saveBoth = (account: string, fields: object) =>
  Promise.all([EmailSubscription, ApplySubscription].map((Model) => Model.updateOne({ account }, { $set: { ...fields, updatedAt: new Date() } }, { upsert: true })));
export function pretendBundle(account: string, plan: string, months: number) {
  const paidUntil = new Date();
  paidUntil.setMonth(paidUntil.getMonth() + months);
  return saveBoth(account, { plan, status: "active", paidUntil, endsAt: null, customerId: "demo", subscriptionId: "demo" });
}
export const endPretendBundle = (account: string) => saveBoth(account, { status: "ended" });

// Where to send someone who picked a plan: Stripe's payment page, or the list if they already have it.
export async function startCheckout(account: string, planId: unknown, origin: string): Promise<string> {
  const plan = EMAIL_PLANS.find((p) => p.id === planId);
  if (!plan) throw new Error("No such plan");
  const saved = await savedPlan(account);
  const state = planState(saved);
  if (state === "open") return "/emails";
  if (state === "unpaid") return openPortal(account, origin);

  const stripe = await emailsStripe();
  if (!stripe) {
    if (!usingDemoDatabase()) throw new Error("No Stripe key is set");
    const paidUntil = new Date();
    paidUntil.setMonth(paidUntil.getMonth() + plan.months);
    await EmailSubscription.updateOne({ account }, { $set: { plan: plan.id, status: "active", paidUntil, endsAt: null, customerId: "demo", subscriptionId: "demo", updatedAt: new Date() } }, { upsert: true });
    return "/emails?welcome=1";
  }
  const customer = await stripeCustomer(account);
  const metadata = { product: PRODUCT, account };
  const open = (product: { product: string } | { product_data: { name: string } }) => stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: plan.price * 100,
          recurring: { interval: "month", interval_count: plan.months },
          ...product,
        },
      },
    ],
    ...(customer ? { customer } : { customer_email: account.includes("@") ? account : undefined }),
    metadata,
    subscription_data: { metadata },
    success_url: `${origin}/api/emails/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing`,
  });
  // A test account doesn't have the live one's products. Nor may the live one, if a product was archived there: that
  // mustn't stop anyone paying.
  const named = { product_data: { name: `Reblet hiring emails, ${plan.name}` } };
  const checkout = usingDemoDatabase()
    ? await open(named)
    : await open({ product: plan.product }).catch((err) => {
        if (!(err instanceof Stripe.errors.StripeInvalidRequestError) || !/product/.test(`${err.param} ${err.message}`)) throw err;
        console.error(`Hiring emails: Stripe can't use product ${plan.product}:`, err.message);
        return open(named);
      });
  if (!checkout.url) throw new Error("Stripe returned no checkout address");
  return checkout.url;
}

// Stripe's own page to change the card, see receipts or cancel. A pretend plan just ends.
export async function openPortal(account: string, origin: string): Promise<string> {
  const saved = await savedPlan(account);
  if (!saved) return "/pricing";
  const stripe = await emailsStripe();
  if (saved.subscriptionId === "demo" || !stripe) {
    if (!usingDemoDatabase()) throw new Error("No Stripe key is set");
    if (isBundle(saved.plan)) await endPretendBundle(account);
    else await EmailSubscription.updateOne({ account }, { $set: { status: "ended", updatedAt: new Date() } });
    return "/pricing";
  }
  return (await stripe.billingPortal.sessions.create({ customer: saved.customerId, return_url: `${origin}/api/emails/return` })).url;
}

// Their account is being deleted: stops the plan now, so they're never charged again. Throws if Stripe can't be reached.
export async function cancelPlan(account: string): Promise<void> {
  const saved = await savedPlan(account);
  if (!saved || saved.status === "ended") return;
  if (saved.subscriptionId !== "demo") {
    const stripe = await emailsStripe();
    if (!stripe) throw new Error("No Stripe key is set");
    const { status } = await stripe.subscriptions.retrieve(saved.subscriptionId);
    if (status !== "canceled" && status !== "incomplete_expired") await stripe.subscriptions.cancel(saved.subscriptionId);
  }
  await EmailSubscription.updateOne({ account }, { $set: { status: "ended", updatedAt: new Date() } });
}

// Back from that page: shows a cancelled plan as cancelled at once.
export async function refreshPlan(account: string): Promise<void> {
  const [saved, stripe] = await Promise.all([savedPlan(account), emailsStripe()]);
  if (stripe && saved?.subscriptionId.startsWith("sub_")) await saveSubscription(await stripe.subscriptions.retrieve(saved.subscriptionId));
}

// ---- What Stripe tells us ----

const idOf = (x: string | { id: string }) => (typeof x === "string" ? x : x.id);

// How a subscription stands in Stripe, as we save it. Null: its first payment hasn't gone through, so not a plan yet.
export function standing(s: Stripe.Subscription) {
  const item = s.items.data[0];
  if (!item || s.status === "incomplete") return null;
  const status: IEmailSubscription["status"] = s.status === "active" || s.status === "trialing" ? "active" : s.status === "past_due" || s.status === "unpaid" ? "unpaid" : "ended";
  const paidUntil = new Date(item.current_period_end * 1000);
  return {
    status,
    paidUntil,
    endsAt: s.cancel_at ? new Date(s.cancel_at * 1000) : s.cancel_at_period_end ? paidUntil : null,
    customerId: idOf(s.customer),
    subscriptionId: s.id,
    updatedAt: new Date(),
  };
}

// Saves a subscription as Stripe has it now. Returns the account it's for, or null if it isn't one of ours.
export async function saveSubscription(s: Stripe.Subscription): Promise<string | null> {
  if (s.metadata?.product === BUNDLE_PRODUCT) return saveBundle(s);
  const account = s.metadata?.account, now = standing(s);
  if (s.metadata?.product !== PRODUCT || !account || !now) return null;
  const fields = { ...now, plan: s.items.data[0].price.recurring?.interval_count === 3 ? "quarter" : "month" };
  await connectDB();
  // Late news about an old subscription must not close the one they bought after it.
  if (now.status === "active") await EmailSubscription.updateOne({ account }, { $set: fields }, { upsert: true });
  else await EmailSubscription.updateOne({ account, subscriptionId: s.id }, { $set: fields });
  return account;
}

// The plan for everything takes the place of one for only the emails or auto apply. That one stops now, and what's left
// of it comes off their next bill.
async function saveBundle(s: Stripe.Subscription): Promise<string | null> {
  const account = s.metadata?.account, now = standing(s);
  if (!account || !now) return null;
  const fields = { ...now, plan: s.items.data[0].price.recurring?.interval === "year" ? "all-year" : "all-month" };
  await connectDB();
  for (const Model of [EmailSubscription, ApplySubscription]) {
    if (now.status !== "active") {
      await Model.updateOne({ account, subscriptionId: s.id }, { $set: fields });
      continue;
    }
    const old = await Model.findOne({ account }).select("status subscriptionId").lean<Pick<Saved, "status" | "subscriptionId">>();
    if (old && old.status !== "ended" && old.subscriptionId !== s.id && old.subscriptionId.startsWith("sub_")) {
      const stripe = await emailsStripe();
      if (!stripe) throw new Error("No Stripe key is set");
      const { status } = await stripe.subscriptions.retrieve(old.subscriptionId);
      if (status !== "canceled" && status !== "incomplete_expired") await stripe.subscriptions.cancel(old.subscriptionId, status === "active" ? { prorate: true, invoice_now: true } : {});
    }
    await Model.updateOne({ account }, { $set: fields }, { upsert: true });
  }
  return account;
}

// Back from paying: opens the list at once instead of waiting for Stripe's notice. Only for the account that paid.
export async function finishCheckout(account: string, sessionId: string): Promise<boolean> {
  const stripe = await emailsStripe();
  if (!stripe || !/^cs_\w+$/.test(sessionId)) return false;
  const checkout = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
  const s = checkout.subscription;
  if (!s || typeof s === "string" || checkout.payment_status === "unpaid" || s.metadata?.account !== account) return false;
  return (await saveSubscription(s)) === account;
}

// A notice from Stripe. Throws on a bad signature. Notices can come late, twice or out of order, so each one only says
// which subscription to look at: what gets saved is how it stands in Stripe now.
// `also` takes what Reblet sells through the same endpoint: the other product's mark, and what saves it.
export async function receiveNotice(body: string, signature: string, also?: { product: string; save: (s: Stripe.Subscription) => Promise<unknown> }): Promise<void> {
  const { secretKey, webhookSecret } = await paymentConfig();
  if (!secretKey || !webhookSecret) throw new Error("Stripe is not set up for the hiring emails");
  const stripe = new Stripe(secretKey);
  const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  const ours = (product?: string) => product !== undefined && [PRODUCT, BUNDLE_PRODUCT, also?.product].includes(product);
  let id: string | null = null;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const { metadata, subscription } = event.data.object;
    if (ours(metadata?.product) && subscription) id = idOf(subscription);
  } else if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    if (ours(event.data.object.metadata?.product)) id = event.data.object.id;
  }
  if (!id) return;
  const s = await stripe.subscriptions.retrieve(id);
  await (s.metadata?.product === also?.product && also ? also.save(s) : saveSubscription(s));
}
