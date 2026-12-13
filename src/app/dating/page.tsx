import type { Metadata } from "next";
import DatingView from "./DatingView";

export const metadata: Metadata = {
  title: "Dating: Chat With Someone New | Reblet",
  description: "Meet someone new in a private 1-on-1 chat. No sign up needed: pick who you are, tap Start and say hi.",
  alternates: { canonical: "/dating" },
};

export default function DatingPage() {
  return <DatingView />;
}
