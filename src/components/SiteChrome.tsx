"use client";

import { usePathname } from "next/navigation";

// The notes app and shared note pages are full screen, so the site's header, footer and promos stay out of them.
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  return /^\/(notes|n)(\/|$)/.test(pathname) ? null : <>{children}</>;
}
