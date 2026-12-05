import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FEED_ENABLED } from "@/lib/features";
import FeedShell from "@/components/feed/FeedShell";

// reblet.com opens the feed, so this is what search results and link previews show for the site.
export const metadata: Metadata = {
  title: "Reblet: The Community for Students & Tech Professionals",
  description: "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
  openGraph: {
    title: "Reblet: The Community for Students & Tech Professionals",
    description: "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
    type: "website",
    url: "https://www.reblet.com/feed",
    siteName: "Reblet",
  },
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
