"use client";

import { usePathname } from "next/navigation";

// The notes app and shared note pages are full screen, so the site's header, footer and promos stay out of them.
// With feedInset, feed pages shift the content clear of the feed's fixed left navigation, which sits over the
// footer's left edge on tablet widths (wider screens center the footer well clear of it).
export default function SiteChrome({ children, feedInset = false }: { children: React.ReactNode; feedInset?: boolean }) {
  const pathname = usePathname() ?? "";
  if (/^\/(notes|n)(\/|$)/.test(pathname)) return null;
  // The dating chat fills the screen under the header, so it has no footer.
  if (feedInset && /^\/dating(\/|$)/.test(pathname)) return null;
  if (feedInset && /^\/(feed|notifications)(\/|$)/.test(pathname)) return <div className="sm:pl-16 lg:pl-0">{children}</div>;
  return <>{children}</>;
}
