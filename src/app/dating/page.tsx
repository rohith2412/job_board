import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";
import DatingView from "./DatingView";

export const metadata: Metadata = {
  title: "Dating: Chat With Someone New | Reblet",
  description: "Meet someone new in a private 1-on-1 chat. No sign up needed: pick who you are, tap Start and say hi.",
  alternates: { canonical: "/dating" },
};

// The dating page's headlines are set in a serif.
const serif = Instrument_Serif({ variable: "--font-dating-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export default function DatingPage() {
  return (
    <div className={serif.variable}>
      <DatingView />
    </div>
  );
}
