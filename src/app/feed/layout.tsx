import type { Metadata } from "next";
import FeedTheme from "@/components/feed/FeedTheme";

export const metadata: Metadata = {
  title: "Feed | Reblet",
  description: "Posts, photos and wins from students chasing software engineering internships and new grad roles.",
};

export default function FeedLayout({ children }: LayoutProps<"/feed">) {
  return (
    <>
      <FeedTheme />
      <div className="flex-1 bg-white text-gray-900 dark:bg-zinc-950 dark:text-zinc-100">{children}</div>
    </>
  );
}
