import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { getServerSession } from "next-auth";
import Stripe from "stripe";
import { isAdmin } from "@/lib/admin-auth";
import { APPLY_PLANS, APPLY_PRODUCT, type Tier } from "@/lib/apply-plans";
import { left, NO_USAGE, nextDay, reliableSites, takePass, spendPass, type Refusal, type Usage } from "@/lib/apply-usage";
import { authOptions } from "@/lib/auth";
import { usingDemoDatabase } from "@/lib/demo-db";
import { emailsStripe, planState } from "@/lib/email-subscriptions";
import { connectDB } from "@/lib/mongodb";
import { paymentConfig } from "@/lib/payment-settings";
import { ApplySite, type IApplySite } from "@/models/ApplySite";
import { ApplySubscription } from "@/models/ApplySubscription";
import { ApplyUsage, type IApplyUsage } from "@/models/ApplyUsage";
import type { IEmailSubscription } from "@/models/EmailSubscription";

// Auto apply: who may use it and how much, and buying, renewing and cancelling Premium. Paid through the same Stripe
// account, webhook and settings as the hiring emails (email-subscriptions.ts).

type Saved = Pick<IEmailSubscription, "plan" | "status" | "paidUntil" | "endsAt" | "customerId" | "subscriptionId">;

async function savedPlan(account: string): Promise<Saved | null> {
  await connectDB();
  return ApplySubscription.findOne({ account }).select("-_id plan status paidUntil endsAt customerId subscriptionId").lean<Saved>();
}

// Only for people signed in with Google: those emails are confirmed, so nobody makes accounts just for more free ones.
export async function applyAccount(): Promise<{ signedIn: boolean; account: string | null }> {
  const user = (await getServerSession(authOptions))?.user;
  const email = user?.email?.trim().toLowerCase();
  return { signedIn: Boolean(email), account: email && user?.google ? email : null };
}

export type ApplyAccess = { signedIn: boolean; account: string | null; tier: Tier; unpaid: boolean; plan: Saved | null; onSale: boolean };

export async function applyAccess(): Promise<ApplyAccess> {
  await connection(); // depends on who asks and on today's date, so never part of a prerendered page
  const { signedIn, account } = await applyAccount();
  const plan = account ? await savedPlan(account) : null;
  const state = planState(plan);
  const demo = usingDemoDatabase();
  const premium = state === "open" || (!demo && Boolean(account) && (await isAdmin()));
  return { signedIn, account, tier: premium ? "premium" : "free", unpaid: state === "unpaid", plan, onSale: demo || (await paymentConfig()).applyOnSale };
}

// ---- Counting ----

async function changeUsage<T extends { usage: Usage }>(account: string, edit: (u: Usage) => T): Promise<T> {
  await connectDB();
  for (let i = 0; i < 5; i++) {
    const doc = await ApplyUsage.findOneAndUpdate({ account }, { $setOnInsert: { account } }, { upsert: true, returnDocument: "after" }).lean<IApplyUsage>();
    const result = edit(doc ?? NO_USAGE);
    const { day, dayUsed, tries, month, monthUsed, passes, browser } = result.usage;
    const saved = await ApplyUsage.updateOne({ account, rev: doc?.rev ?? 0 }, { $set: { day, dayUsed, tries, month, monthUsed, passes, browser }, $inc: { rev: 1 } });
    if (saved.modifiedCount) return result;
  }
  throw new Error("Auto apply's count is busy");
}

const sites = async () => reliableSites(await ApplySite.find().lean<IApplySite[]>());

// What the extension shows and goes by.
export async function applySummary(access: ApplyAccess) {
  const { signedIn, account, tier, unpaid, onSale } = access, now = Date.now();
  await connectDB();
  const usage = account ? await ApplyUsage.findOne({ account }).lean<IApplyUsage>() : null;
  const rest = left(usage ?? NO_USAGE, tier, now);
  return {
    signedIn, google: account !== null, tier, unpaid, onSale,
    left: rest.day, monthLeft: tier === "premium" ? rest.month : null, resetsAt: nextDay(now),
    prices: APPLY_PLANS.toReversed().map((p) => `$${p.price} ${p.months === 1 ? "a month" : `for ${p.months} months`}`).join(" or "),
    sites: await sites(),
  };
}

// Someone else already had their free ones today in this browser.
const sharedBrowser = (account: string, browser: string) =>
  ApplyUsage.exists({ browser, account: { $ne: account }, day: new Date().toISOString().slice(0, 10), dayUsed: { $gt: 0 } });

// It runs in one browser at a time: starting here stops it anywhere else.
export async function startHere(account: string, tier: Tier, browser: string): Promise<"shared" | null> {
  await connectDB();
  if (tier === "free" && (await sharedBrowser(account, browser))) return "shared";
  await changeUsage(account, (usage) => ({ usage: { ...usage, browser } }));
  return null;
}

// Before each application. The answer is a pass to send one, or why not. "site": Premium only.
export async function givePass(account: string, tier: Tier, browser: string, host: string): Promise<{ pass: string } | { no: Refusal | "site" }> {
  await connectDB();
  if (tier === "free" && !(await sites()).includes(host)) return { no: "site" };
  const id = randomUUID();
  const { no } = await changeUsage(account, (usage) => takePass(usage, tier, { browser, host, id }, Date.now()));
  return no ? { no } : { pass: id };
}

// How it went. "back": it was never pressed, so it says nothing about the site.
export async function passResult(account: string, id: string, result: "sent" | "failed" | "back"): Promise<void> {
  const { pass } = await changeUsage(account, (usage) => spendPass(usage, id, result === "sent", Date.now()));
  if (pass && result !== "back") await ApplySite.updateOne({ _id: pass.host }, { $inc: { [result]: 1 } }, { upsert: true });
}

// ---- Buying and managing ----

const HOME = "/auto-apply";

export async function startApplyCheckout(account: string, planId: unknown, origin: string): Promise<string> {
  const plan = APPLY_PLANS.find((p) => p.id === planId);
  if (!plan) throw new Error("No such plan");
  const saved = await savedPlan(account);
  const state = planState(saved);
  if (state === "open") return HOME;
  if (state === "unpaid") return openApplyPortal(account, origin);

  const stripe = await emailsStripe();
  if (!stripe) {
    if (!usingDemoDatabase()) throw new Error("No Stripe key is set");
    const paidUntil = new Date();
    paidUntil.setMonth(paidUntil.getMonth() + plan.months);
    await ApplySubscription.updateOne({ account }, { $set: { plan: plan.id, status: "active", paidUntil, endsAt: null, customerId: "demo", subscriptionId: "demo", updatedAt: new Date() } }, { upsert: true });
    return HOME;
  }
  const metadata = { product: APPLY_PRODUCT, account };
  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: plan.price * 100,
          recurring: { interval: "month", interval_count: plan.months },
          ...(plan.product && !usingDemoDatabase() ? { product: plan.product } : { product_data: { name: `Reblet auto apply Premium, ${plan.name}` } }),
        },
      },
    ],
    ...(saved?.customerId.startsWith("cus_") ? { customer: saved.customerId } : { customer_email: account }),
    metadata,
    subscription_data: { metadata },
    success_url: `${origin}/api/auto-apply/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}${HOME}`,
  });
  if (!checkout.url) throw new Error("Stripe returned no checkout address");
  return checkout.url;
}

// Stripe's own page to change the card, see receipts or cancel. A pretend plan just ends.
export async function openApplyPortal(account: string, origin: string): Promise<string> {
  const saved = await savedPlan(account);
  if (!saved) return HOME;
  const stripe = await emailsStripe();
  if (saved.subscriptionId === "demo" || !stripe) {
    if (!usingDemoDatabase()) throw new Error("No Stripe key is set");
    await ApplySubscription.updateOne({ account }, { $set: { status: "ended", updatedAt: new Date() } });
    return HOME;
  }
  return (await stripe.billingPortal.sessions.create({ customer: saved.customerId, return_url: `${origin}/api/auto-apply/return` })).url;
}

// Their account is being deleted: stops the plan now and forgets the counts. Throws if Stripe can't be reached.
export async function forgetApply(account: string): Promise<void> {
  const saved = await savedPlan(account);
  if (saved && saved.status !== "ended") {
    if (saved.subscriptionId !== "demo") {
      const stripe = await emailsStripe();
      if (!stripe) throw new Error("No Stripe key is set");
      const { status } = await stripe.subscriptions.retrieve(saved.subscriptionId);
      if (status !== "canceled" && status !== "incomplete_expired") await stripe.subscriptions.cancel(saved.subscriptionId);
    }
    await ApplySubscription.updateOne({ account }, { $set: { status: "ended", updatedAt: new Date() } });
  }
  await ApplyUsage.deleteOne({ account });
}

// ---- What Stripe tells us ----

const idOf = (x: string | { id: string }) => (typeof x === "string" ? x : x.id);

// Saves a subscription as Stripe has it now. Returns the account it's for, or null if it isn't for auto apply.
export async function saveApplySubscription(s: Stripe.Subscription): Promise<string | null> {
  const account = s.metadata?.account, item = s.items.data[0];
  if (s.metadata?.product !== APPLY_PRODUCT || !account || !item) return null;
  // Its first payment hasn't gone through: not a plan yet.
  if (s.status === "incomplete") return null;
  const status = s.status === "active" || s.status === "trialing" ? "active" : s.status === "past_due" || s.status === "unpaid" ? "unpaid" : "ended";
  const paidUntil = new Date(item.current_period_end * 1000);
  const fields = {
    plan: item.price.recurring?.interval_count === 3 ? "quarter" : "month",
    status,
    paidUntil,
    endsAt: s.cancel_at ? new Date(s.cancel_at * 1000) : s.cancel_at_period_end ? paidUntil : null,
    customerId: idOf(s.customer),
    subscriptionId: s.id,
    updatedAt: new Date(),
  };
  await connectDB();
  // Late news about an old subscription must not close the one they bought after it.
  if (status === "active") await ApplySubscription.updateOne({ account }, { $set: fields }, { upsert: true });
  else await ApplySubscription.updateOne({ account, subscriptionId: s.id }, { $set: fields });
  return account;
}

// Back from Stripe's page for cards and cancelling: shows the change at once.
export async function refreshApplyPlan(account: string): Promise<void> {
  const [saved, stripe] = await Promise.all([savedPlan(account), emailsStripe()]);
  if (stripe && saved?.subscriptionId.startsWith("sub_")) await saveApplySubscription(await stripe.subscriptions.retrieve(saved.subscriptionId));
}

// Back from paying: turns Premium on at once instead of waiting for Stripe's notice. Only for the account that paid.
export async function finishApplyCheckout(account: string, sessionId: string): Promise<boolean> {
  const stripe = await emailsStripe();
  if (!stripe || !/^cs_\w+$/.test(sessionId)) return false;
  const checkout = await stripe.checkout.sessions.retrieve(sessionId, { expand: ["subscription"] });
  const s = checkout.subscription;
  if (!s || typeof s === "string" || checkout.payment_status === "unpaid" || s.metadata?.account !== account) return false;
  return (await saveApplySubscription(s)) === account;
}
