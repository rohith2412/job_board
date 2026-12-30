import { cacheLife } from "next/cache";
import Link from "next/link";
import { connection } from "next/server";
import { usingDemoDatabase } from "@/lib/demo-db";
import { EMAIL_PLANS } from "@/lib/email-plans";
import { paymentView } from "@/lib/payment-settings";

// Whether the hiring emails can be bought. Only the yes or no is kept, for a minute, never the keys saved beside it.
async function onSale() {
  "use cache";
  cacheLife("minutes");
  return usingDemoDatabase() || (await paymentView()).onSale;
}

// The box in the email guides that leads to the plans. Nothing until the emails are on sale, as /pricing isn't there
// yet; and nothing if that can't be read, so an article never fails over it.
export default async function EmailsCta() {
  await connection();
  if (!(await onSale().catch(() => false))) return null;
  const lowest = Math.min(...EMAIL_PLANS.map((p) => p.price));
  return (
    <aside className="not-prose my-10 border border-gray-900 p-6 dark:border-white/25">
      <p className="text-lg font-semibold tracking-tight text-gray-900 dark:text-zinc-100">Skip the searching. Get the HR emails.</p>
      <p className="mt-2 text-[15px] leading-relaxed text-gray-600 dark:text-zinc-400">
        Hiring inboxes companies publish, and the contacts in open job posts, sorted by industry with the open jobs beside each one. From ${lowest} a month, cancel anytime.
      </p>
      <Link href="/pricing" prefetch={false} className="mt-5 inline-flex min-h-11 items-center bg-gray-900 px-5 text-sm font-semibold text-white hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-zinc-200">
        See the plans
      </Link>
    </aside>
  );
}
