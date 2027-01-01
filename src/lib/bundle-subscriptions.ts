import { applyAccess, finishApplyCheckout, openApplyPortal } from "@/lib/apply-subscriptions";
import { BUNDLE_PLANS, BUNDLE_PRODUCT, isBundle } from "@/lib/bundle-plans";
import { usingDemoDatabase } from "@/lib/demo-db";
import { emailsAccess, emailsStripe, openPortal, pretendBundle, stripeCustomer } from "@/lib/email-subscriptions";
import { paymentConfig } from "@/lib/payment-settings";

// Buying the hiring emails and auto apply Premium together. Once paid it's saved as both plans (saveBundle in
// email-subscriptions.ts), so renewing, cancelling and who may use what work as for either one.

// On sale while both parts are.
export async function bundleOnSale(): Promise<boolean> {
  const { onSale, applyOnSale } = await paymentConfig();
  return usingDemoDatabase() || (onSale && applyOnSale);
}

// Only for people signed in with Google, like auto apply: pass applyAccount's account.
export async function startBundleCheckout(account: string, planId: unknown, origin: string): Promise<string> {
  const plan = BUNDLE_PLANS.find((p) => p.id === planId);
  if (!plan) throw new Error("No such plan");
  const [emails, apply] = await Promise.all([emailsAccess(), applyAccess()]);
  // A failed payment is put right first.
  if (apply.unpaid) return openApplyPortal(account, origin);
  if (emails.state === "unpaid") return openPortal(account, origin);
  if (isBundle(apply.plan?.plan) && apply.tier === "premium" && emails.state === "open") return "/pricing";

  const stripe = await emailsStripe();
  if (!stripe) {
    if (!usingDemoDatabase()) throw new Error("No Stripe key is set");
    await pretendBundle(account, plan.id, plan.months);
    return "/pricing";
  }
  const customer = await stripeCustomer(account);
  const metadata = { product: BUNDLE_PRODUCT, account };
  const checkout = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: plan.price * 100,
          recurring: { interval: plan.id === "all-year" ? "year" : "month" },
          product_data: { name: `Reblet Everything, ${plan.name}` },
        },
      },
    ],
    ...(customer ? { customer } : { customer_email: account }),
    metadata,
    subscription_data: { metadata },
    success_url: `${origin}/api/everything/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing`,
  });
  if (!checkout.url) throw new Error("Stripe returned no checkout address");
  return checkout.url;
}

export const finishBundleCheckout = finishApplyCheckout;
