import { NextRequest, NextResponse } from "next/server";
import { getViewer } from "@/lib/social";
import { changeTrackerPrefs } from "@/lib/tracker";

// Hides, unhides, stars or unstars companies in the signed-in person's tracker. Body: { action, companies }.
export async function POST(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to use the tracker." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { action?: unknown; companies?: unknown } | null;
  const prefs = await changeTrackerPrefs(viewer.id, body?.action, body?.companies);
  if (!prefs) return NextResponse.json({ error: "That change couldn't be saved." }, { status: 400 });
  return NextResponse.json(prefs);
}
