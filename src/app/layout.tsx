import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Anaheim } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import ThemeController from "@/components/ThemeController";
import IosInputZoomFix from "@/components/IosInputZoomFix";
import DemoBanner from "@/components/DemoBanner";
import "./globals.css";
import Navbar from "@/components/Navbar";
import PageTracker from "@/components/PageTracker";
import LocationTracker from "@/components/LocationTracker";
import CookieConsent from "@/components/CookieConsent";
import EmailsAd from "@/components/EmailsAd";
import EmailsBar from "@/components/EmailsBar";
import FeaturedSpotlight from "@/components/FeaturedSpotlight";
import SessionProvider from "@/components/SessionProvider";
import Footer from "@/components/Footer";
import SiteChrome from "@/components/SiteChrome";
import { TRAP_PATH } from "@/lib/firewall/trap";
const anaheim = Anaheim({
  variable: "--font-anaheim",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Reblet: The Community for Students & Tech Professionals",
    template: "%s",
  },
  description:
    "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
  openGraph: {
    title: "Reblet: The Community for Students & Tech Professionals",
    description: "Share wins, ask questions and grow your tech career with students and working professionals. Plus SWE internships and new grad jobs, updated daily.",
    type: "website",
    url: "https://www.reblet.com",
    siteName: "Reblet",
  },
  icons: {
    // The tab icon has rounded corners; favicon.png stays square for the places that round it themselves.
    icon: "/favicon-round.png",
  },
  metadataBase: new URL("https://www.reblet.com"),
  robots: {
    index: true,
    follow: true,
  },
  other: {
    "google-adsense-account": "ca-pub-7656656037446061",
  },
};

// Edge to edge on phones, so the tab bar and sheets can pad themselves clear of the home indicator.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // The feed theme script may add "dark" before hydration.
      suppressHydrationWarning
      className={`${anaheim.variable} h-full antialiased bg-white`}
    >
      <body className="min-h-full flex flex-col">
        <Script id="feed-theme" strategy="beforeInteractive">
          {THEME_BOOT_SCRIPT}
        </Script>
        <Suspense fallback={null}><ThemeController /></Suspense>
        <Suspense fallback={null}><IosInputZoomFix /></Suspense>
        <SessionProvider>
          <DemoBanner />
          <SiteChrome>
            <EmailsBar />
            <Navbar />
            <FeaturedSpotlight />
          </SiteChrome>
          <Suspense fallback={null}><PageTracker /></Suspense>
          <LocationTracker />
          {children}
          <SiteChrome feedInset>
            <Footer />
          </SiteChrome>
          <CookieConsent />
          <Suspense fallback={null}><EmailsAd /></Suspense>
        </SessionProvider>
        <Analytics />
        {/* The firewall's bot trap (src/lib/firewall): off-screen, skipped by keyboards and screen readers, and
            forbidden by robots.txt, so only scrapers that follow every link open it. A plain link, never prefetched. */}
        <a href={TRAP_PATH} rel="nofollow" tabIndex={-1} aria-hidden="true" className="fixed -left-[9999px] top-0 h-px w-px overflow-hidden">
          All jobs index
        </a>
      </body>
    </html>
  );
}
