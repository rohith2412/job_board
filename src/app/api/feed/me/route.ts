import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { User } from "@/models/User";

export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  // realPhoto drives the feed's "add a photo" nudge (and the For you ranking boost).
  const flags = (await User.findById(viewer.id).select("realPhoto").lean()) as { realPhoto?: boolean } | null;
  return NextResponse.json(
    { user: { id: viewer.id, name: viewer.name, image: viewer.image, isAdmin: viewer.isAdmin, realPhoto: Boolean(flags?.realPhoto) } },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// Updates the viewer's public bio.
export async function PATCH(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const update: { bio?: string } = {};
  if (body.bio !== undefined) {
    const clean = String(body.bio ?? "").replace(/\s+/g, " ").trim();
    if (clean.length > 160) return NextResponse.json({ error: "Keep your bio under 160 characters" }, { status: 400 });
    update.bio = clean;
  }
  await User.updateOne({ _id: viewer.id }, { $set: update });
  return NextResponse.json(update);
}
