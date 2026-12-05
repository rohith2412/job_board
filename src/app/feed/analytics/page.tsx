import type { Metadata } from "next";
import AnalyticsView from "./AnalyticsView";

export const metadata: Metadata = {
  title: "Analytics | Reblet",
  robots: { index: false },
};

export default function AnalyticsPage() {
  return <AnalyticsView />;
}
