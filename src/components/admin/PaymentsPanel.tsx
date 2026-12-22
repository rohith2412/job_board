"use client";

import { useEffect, useState } from "react";
import type { PaymentChange, PaymentPlace, PaymentView } from "@/lib/payment-settings";

const card = "rounded-2xl border border-gray-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/60";
const heading = "mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-zinc-500";
const input = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm text-gray-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100";
const quiet = "text-xs text-gray-500 underline underline-offset-2 cursor-pointer disabled:opacity-50 dark:text-zinc-400";

const NOTICES = "checkout.session.completed, checkout.session.async_payment_succeeded, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted";

function Status({ place, demo }: { place: PaymentPlace; demo: boolean }) {
  const { key, webhook, onSale } = place;
  const keyText = !key ? "No Stripe key" : key.right ? `${key.kind === "test" ? "Test" : "Live"} key, ends in ${key.end}` : key.kind === "live" ? "Has a live key; the demo needs a test key" : "Not a live key; the site needs a live key";
  return (
    <span className="mt-1 block space-y-0.5 text-xs text-gray-600 dark:text-zinc-400">
      <span className="block">{keyText}</span>
      <span className="block">{webhook ? "Webhook secret set" : "No webhook secret"}</span>
      {!demo && <span className="block">{onSale ? "On sale" : "Not on sale"}</span>}
    </span>
  );
}

// The admin page's Payments tab: whether the hiring emails' Stripe settings come from Vercel or from here, and the ones
// saved here. A saved secret is never shown again, only the end of the key.
export default function PaymentsPanel() {
  const [view, setView] = useState<PaymentView | null>(null);
  const [secretKey, setSecretKey] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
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
  const { source, demo, admin } = view;
  // Nothing usable in Vercel: a key saved here is used at once.
  const switchOver = Boolean(secretKey.trim()) && source === "vercel" && !view.vercel.key?.right;
  const places = [
    { id: "vercel" as const, name: demo ? "Vercel (.env.local here)" : "Vercel" },
    { id: "admin" as const, name: "This page" },
  ];

  return (
    <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
      {message && (
        <p role={message.bad ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${message.bad ? "bg-red-50 text-red-800 dark:bg-red-500/10 dark:text-red-300" : "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300"}`}>
          {message.text}
        </p>
      )}

      <fieldset className={card} disabled={busy}>
        <legend className="sr-only">Where the Stripe keys come from</legend>
        <p className={heading}>Use the Stripe keys from</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {places.map((p) => (
            <label key={p.id} className="flex cursor-pointer gap-3 rounded-xl border border-gray-200 p-3 has-checked:border-gray-900 has-checked:ring-1 has-checked:ring-gray-900 dark:border-zinc-800 dark:has-checked:border-white dark:has-checked:ring-white">
              <input type="radio" name="source" checked={source === p.id} onChange={() => save({ source: p.id }, p.id === "admin" ? "Now using the keys from this page." : "Now using the keys from Vercel.")} className="mt-0.5 h-4 w-4 shrink-0 accent-gray-900 dark:accent-white" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-gray-900 dark:text-zinc-100">{p.name}</span>
                <Status place={view[p.id]} demo={demo} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <form
        className={card}
        onSubmit={(e) => {
          e.preventDefault();
          save({ ...(secretKey.trim() && { secretKey }), ...(webhookSecret.trim() && { webhookSecret }), ...(switchOver && { source: "admin" }) }, switchOver ? "Saved. Now using the keys from this page." : "Saved.");
        }}
      >
        <p className={heading}>Keys saved on this page</p>
        <div className="mb-3">
          <label htmlFor="stripe-key" className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Stripe secret key</label>
          <input id="stripe-key" type="password" autoComplete="off" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} placeholder={admin.key ? `Saved, ends in ${admin.key.end}` : demo ? "sk_test_..." : "sk_live_..."} className={input} />
          {admin.key && <button type="button" disabled={busy} onClick={() => save({ secretKey: "", ...(source === "admin" && { source: "vercel" }), onSale: false }, "Key removed. Using Vercel's.")} className={`mt-1 ${quiet}`}>Remove</button>}
        </div>
        <div className="mb-4">
          <label htmlFor="stripe-webhook" className="mb-1 block text-sm font-medium text-gray-900 dark:text-zinc-100">Webhook signing secret</label>
          <input id="stripe-webhook" type="password" autoComplete="off" value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)} placeholder={admin.webhook ? "Saved" : "whsec_..."} className={input} />
        </div>
        <button disabled={busy || !(secretKey.trim() || webhookSecret.trim())} className="cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black">
          {busy ? "Checking" : "Save"}
        </button>
        <p className="mt-3 text-xs text-gray-500 dark:text-zinc-400">Saved encrypted and never shown again. The key is checked with Stripe first.</p>
        {!demo && (
          <label className="mt-4 flex cursor-pointer items-center gap-3 border-t border-gray-100 pt-4 text-sm font-medium text-gray-900 dark:border-zinc-800 dark:text-zinc-100">
            <input type="checkbox" checked={admin.onSale} disabled={busy} onChange={(e) => save({ onSale: e.target.checked }, e.target.checked ? "On sale." : "Not on sale.")} className="h-4 w-4 accent-gray-900 dark:accent-white" />
            Sell the hiring emails (opens /emails and /pricing to everyone{source === "vercel" && ", once the keys come from this page"})
          </label>
        )}
      </form>

      <div className={`${card} text-xs text-gray-600 dark:text-zinc-400`}>
        <p className={heading}>In Stripe and Vercel</p>
        <p>Webhook address to add in Stripe:</p>
        <p className="mt-1 break-all font-mono text-gray-900 dark:text-zinc-100">https://www.reblet.com/api/emails/webhook</p>
        <p className="mt-3">Events to send:</p>
        <p className="mt-1 font-mono text-gray-900 [overflow-wrap:anywhere] dark:text-zinc-100">{NOTICES}</p>
        <p className="mt-3">Names to use in Vercel:</p>
        <p className="mt-1 font-mono text-gray-900 [overflow-wrap:anywhere] dark:text-zinc-100">STRIPE_SECRET_KEY, STRIPE_EMAILS_WEBHOOK_SECRET, HIRING_EMAILS_ON_SALE=1</p>
      </div>
    </div>
  );
}
