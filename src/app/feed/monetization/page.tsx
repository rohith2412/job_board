import type { Metadata } from "next";
import MonetizationView from "./MonetizationView";

export const metadata: Metadata = {
  title: "Monetization | Reblet",
  robots: { index: false },
};

export default function MonetizationPage() {
  return <MonetizationView />;
}
