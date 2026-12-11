import type { Metadata } from "next";
import Link from "next/link";
import UnsubscribeEmailsForm from "@/components/UnsubscribeEmailsForm";

export const metadata: Metadata = {
  title: "Unsubscribe from Reblet emails",
  robots: { index: false, follow: false },
};

// Linked from the bottom of the "someone posted on Reblet" emails.
export default function UnsubscribeEmailsPage() {
  return (
    <main className="min-h-screen bg-white flex items-center justify-center px-6 dark:bg-[#0f1113]">
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        <Link href="/" className="mb-8">
          <img src="/favicon.png" alt="Reblet" className="w-12 h-12 rounded-2xl" />
        </Link>
        <UnsubscribeEmailsForm />
        <Link href="/feed" className="mt-8 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors dark:text-zinc-400 dark:hover:text-zinc-100">
          Go to Reblet →
        </Link>
      </div>
    </main>
  );
}
