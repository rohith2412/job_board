import type { Metadata } from "next";
import { getRecruiterStats } from "@/lib/data";
import PostJobApp from "./PostJobApp";

export const metadata: Metadata = {
  title: "Hire on Reblet | Post internships and new grad jobs",
  description: "Post internships and new grad roles on Reblet for free and reach CS students and early-career engineers.",
  alternates: { canonical: "https://www.reblet.com/employers" },
};

export default async function PostJobPage() {
  const stats = await getRecruiterStats();
  return <PostJobApp stats={stats} />;
}
