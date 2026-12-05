import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { aiAccountLimit, setupAiAccounts } from "@/lib/feed-bots";

export const maxDuration = 300;

// Admin only: creates the AI accounts (capped by FEED_AI_ACCOUNTS, max 10) with starter posts.
export async function POST() {
  await connection();
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ limit: aiAccountLimit(), ...(await setupAiAccounts()) });
}
