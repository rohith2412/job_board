import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FEED_ENABLED } from "@/lib/features";
import FeedShell from "@/components/feed/FeedShell";
import SignInPrompt from "@/components/feed/SignInPrompt";
import FeedGuides from "@/components/feed/FeedGuides";

// reblet.com opens the feed, so this is what search results and link previews show for the site.
export const metadata: Metadata = {
  title: "Reblet: The Community for Students & Tech Professionals",
  description: "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
  // Filtered views (?topic=, ?q=, ?tab=) all point search engines at the one feed page; posts, profiles and
  // topic pages set their own.
  alternates: { canonical: "/feed" },
  openGraph: {
    title: "Reblet: The Community for Students & Tech Professionals",
    description: "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
    type: "website",
    url: "https://www.reblet.com/feed",
    siteName: "Reblet",
    // The creator program card; posts, profiles and topic pages set their own picture.
    images: [{ url: "/og-creators.png", width: 1200, height: 630, alt: "Reblet Creator Program: get paid for what you post" }],
  },
  // X shows the picture as a large card only when asked to.
  twitter: {
    card: "summary_large_image",
    title: "Reblet: The Community for Students & Tech Professionals",
    description: "Get paid for what you post. Join the Reblet Creator Program.",
    images: ["/og-creators.png"],
  },
};

export default function FeedLayout({ children }: LayoutProps<"/feed">) {
  // The feed is paused; its pages send visitors to the job board.
  if (!FEED_ENABLED) redirect("/jobs");
  return (
    <div className="flex-1 bg-white text-gray-900 dark:bg-[#09090b] dark:text-zinc-100">
      <Suspense fallback={null}>
        <FeedShell guides={<FeedGuides />}>{children}</FeedShell>
      </Suspense>
      {/* Every feed page (home, posts, profiles, topics, messages) asks signed-out visitors to sign in. */}
      <SignInPrompt />
    </div>
  );
}
