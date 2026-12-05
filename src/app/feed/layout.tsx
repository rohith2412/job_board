import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FEED_ENABLED } from "@/lib/features";
import FeedShell from "@/components/feed/FeedShell";

export const metadata: Metadata = {
  title: "Feed | Reblet",
  description: "Posts, photos and wins from students chasing software engineering internships and new grad roles.",
};

export default function FeedLayout({ children }: LayoutProps<"/feed">) {
  // The feed is paused; its pages send visitors to the job board.
  if (!FEED_ENABLED) redirect("/jobs");
  return (
    <div className="flex-1 bg-white text-gray-900 dark:bg-[#0f1113] dark:text-zinc-100">
      <Suspense fallback={null}>
        <FeedShell>{children}</FeedShell>
      </Suspense>
    </div>
  );
}
