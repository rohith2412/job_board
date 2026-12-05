import type { Metadata } from "next";
import { Suspense } from "react";
import FeedShell from "@/components/feed/FeedShell";

export const metadata: Metadata = { title: "Notifications | Reblet" };

export default function NotificationsLayout({ children }: LayoutProps<"/notifications">) {
  return (
    <div className="flex-1 bg-white text-gray-900 dark:bg-[#0f1113] dark:text-zinc-100">
      <Suspense fallback={null}>
        <FeedShell>{children}</FeedShell>
      </Suspense>
    </div>
  );
}
