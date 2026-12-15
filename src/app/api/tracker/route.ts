import { NextRequest, NextResponse } from "next/server";
import { getViewer } from "@/lib/social";
import { saveTrackerMark } from "@/lib/tracker";

// Saves the signed-in person's status and/or note for one job in their job tracker.
// Body: { slug, status?, note? }.
export async function POST(req: NextRequest) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to use the tracker." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { slug?: unknown; status?: unknown; note?: unknown } | null;
  if (!body || typeof body.slug !== "string") return NextResponse.json({ error: "Missing job." }, { status: 400 });

  const mark = await saveTrackerMark(viewer.id, body.slug, { status: body.status, note: body.note });
  if (!mark) return NextResponse.json({ error: "That change couldn't be saved." }, { status: 400 });
  return NextResponse.json(mark);
}
