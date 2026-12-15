import { redirect } from "next/navigation";

// The home page is the job list; the feed is a tap away (the globe in the Jobs navbar).
export default function Home() {
  redirect("/jobs");
}
