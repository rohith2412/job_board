import type { Metadata } from "next";
import MessagesView from "../MessagesView";

export const metadata: Metadata = {
  title: "Messages | Reblet",
  robots: { index: false, follow: false },
};

// Chats are private and rendered per request.
export const instant = false;

export default async function ChatPage({ params }: PageProps<"/feed/messages/[userId]">) {
  const { userId } = await params;
  return <MessagesView activeId={userId} />;
}
