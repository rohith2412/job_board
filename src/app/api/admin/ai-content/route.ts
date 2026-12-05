import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { getShowAiContent, setShowAiContent } from "@/lib/ai-content";

// Admin only: whether the AI accounts' content shows in the feed.
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ enabled: await getShowAiContent() }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer?.isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { enabled } = await req.json().catch(() => ({}));
  if (typeof enabled !== "boolean") return NextResponse.json({ error: "Missing enabled" }, { status: 400 });
  return NextResponse.json({ enabled: await setShowAiContent(enabled) });
}
