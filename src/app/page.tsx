import { redirect } from "next/navigation";

// The home page is the feed.
export default function Home() {
  redirect("/feed");
}
