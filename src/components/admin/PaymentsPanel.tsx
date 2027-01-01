"use client";

import { useEffect, useState } from "react";
import { button, card, heading, input, quiet, SavedValue, type Fresh } from "@/components/admin/SavedValue";
import VariablesCard from "@/components/admin/VariablesCard";
import { APPLY_PLANS } from "@/lib/apply-plans";
import { BUNDLE_PLANS } from "@/lib/bundle-plans";
import { EMAIL_PLANS } from "@/lib/email-plans";
import type { PaymentChange, PaymentView } from "@/lib/payment-settings";

const NOTICES = "checkout.session.completed, checkout.session.async_payment_succeeded, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted";

async function showSecret(show: "secretKey" | "webhookSecret"): Promise<string> {
  const res = await fetch("/api/admin/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ show }) });
  return res.ok ? (await res.json()).value : "";
}

// The admin page's Payments tab: the hiring emails' Stripe settings, and any other variable.
export default function PaymentsPanel() {
  const [view, setView] = useState<PaymentView | null>(null);
  const [secretKey, setSecretKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [fresh, setFresh] = useState<Record<string, Fresh>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/admin/payments", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => alive && setView(d))
      .catch(() => alive && setMessage({ text: "Couldn't load the payment settings. Refresh to try again.", bad: true }));
    return () => {
      alive = false;
    };
  }, []);

  async function save(change: PaymentChange, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) });
      const d = await res.json();
      if (!res.ok) return setMessage({ text: d.error || "Couldn't save. Try again.", bad: true });
      setView(d);
      for (const [name, value] of Object.entries(change)) if (typeof value === "string" && value.trim()) setFresh((all) => ({ ...all, [name]: { value: value.trim(), at: (all[name]?.at ?? 0) + 1 } }));
      setSecretKey("");
      setWebhookSecret("");
      setMessage({ text: done, bad: false });
    } catch {
      setMessage({ text: "Couldn't save. Try again.", bad: true });
    } finally {
      setBusy(false);
    }
  }

  if (!view) return <div className="px-4 py-4 sm:px-6 sm:py-6"><p className={`${card} text-sm text-gray-500 dark:text-zinc-400`}>{message?.text ?? "Loading"}</p></div>;
  const { demo, key, webhook, onSale, applyOnSale } = view;

  return (
    <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      {message && (
        <p role={message.bad ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${message.bad ? "bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300" : "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300"}`}>
          {message.text}
        </p>
      )}

      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...(secretKey.trim() && { secretKey }), ...(webhookSecret.trim() && { webhookSecret }) }, "Saved. The site uses it from now on.");
        }}
      >
        <p className={heading}>Stripe keys</p>
        <div className="mb-3">
          <label htmlFor="stripe-key" className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Stripe secret key</label>
          <input id="stripe-key" autoComplete="off" spellCheck={false} value={secretKey} onChange={(e) => setSecretKey(e.target.value)} placeholder={key ? "Paste a new one to change it" : demo ? "sk_test_..." : "sk_live_..."} className={input} />
          {key && (
            <SavedValue key={fresh.secretKey?.at ?? 0} fresh={fresh.secretKey?.value} load={() => showSecret("secretKey")}>
              <button type="button" disabled={busy} onClick={() => save({ secretKey: "", onSale: false, applyOnSale: false }, "Key removed.")} className={quiet}>Remove</button>
            </SavedValue>
          )}
        </div>
        <div className="mb-4">
          <label htmlFor="stripe-webhook" className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Webhook signing secret</label>
          <input id="stripe-webhook" autoComplete="off" spellCheck={false} value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} placeholder={webhook ? "Paste a new one to change it" : "whsec_..."} className={input} />
          {webhook && (
            <SavedValue key={fresh.webhookSecret?.at ?? 0} fresh={fresh.webhookSecret?.value} load={() => showSecret("webhookSecret")}>
              <button type="button" disabled={busy} onClick={() => save({ webhookSecret: "", onSale: false, applyOnSale: false }, "Webhook secret removed.")} className={quiet}>Remove</button>
            </SavedValue>
          )}
        </div>
        <button disabled={busy || !(secretKey.trim() || webhookSecret.trim())} className={button}>
          {busy ? "Checking" : "Save"}
        </button>
        <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">One key covers every plan ({[...EMAIL_PLANS, ...APPLY_PLANS, ...BUNDLE_PLANS].map((p) => `$${p.price}`).join(", ")}). Nothing to create in Stripe for each. Saved encrypted, and checked with Stripe first.</p>
        {!demo && (
          <label className="mt-4 flex cursor-pointer items-center gap-3 border-t border-gray-100 pt-4 text-sm font-medium text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
            <input type="checkbox" checked={onSale} disabled={busy} onChange={(e) => save({ onSale: e.target.checked }, e.target.checked ? "On sale." : "Not on sale.")} className="h-4 w-4 accent-gray-900 dark:accent-white" />
            Sell the hiring emails (opens /emails and /pricing to everyone)
          </label>
        )}
        {!demo && (
          <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm font-medium text-gray-900 dark:text-zinc-100">
            <input type="checkbox" checked={applyOnSale} disabled={busy} onChange={(e) => save({ applyOnSale: e.target.checked }, e.target.checked ? "On sale." : "Not on sale.")} className="h-4 w-4 accent-gray-900 dark:accent-white" />
            Sell auto apply Premium (shows the plans on /auto-apply and in the extension)
          </label>
        )}
      </form>

      <VariablesCard />

      <div className={`${card} text-xs text-gray-600 dark:text-zinc-400`}>
        <p className={heading}>In Stripe</p>
        <p>Webhook address to add in Stripe:</p>
        <p className="mt-1 break-all font-mono text-gray-900 dark:text-zinc-100">https://www.reblet.com/api/emails/webhook</p>
        <p className="mt-3">Events to send:</p>
        <p className="mt-1 font-mono text-gray-900 [overflow-wrap:anywhere] dark:text-zinc-100">{NOTICES}</p>
      </div>
    </div>
  );
}
