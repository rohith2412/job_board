import type { Metadata } from "next";
import MessagesView from "./MessagesView";

export const metadata: Metadata = {
  title: "Messages | Reblet",
  robots: { index: false, follow: false },
};

export default function MessagesPage() {
  return <MessagesView activeId={null} />;
}
