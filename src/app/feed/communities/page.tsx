import type { Metadata } from "next";
import CommunitiesView from "./CommunitiesView";

export const metadata: Metadata = {
  title: "Communities | Reblet",
  description: "Join a community on Reblet, or start your own and set its rules.",
  alternates: { canonical: "/feed/communities" },
};

export default function CommunitiesPage() {
  return <CommunitiesView />;
}
