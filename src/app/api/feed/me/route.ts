import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { User } from "@/models/User";
import { avatarNumber, avatarToken, resolveImage } from "@/lib/avatars";

export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(
    { user: { id: viewer.id, name: viewer.name, image: viewer.image, isAdmin: viewer.isAdmin } },
    { headers: { "Cache-Control": "no-store" } }
  );
}

// Updates the viewer's public bio and/or picks one of the built-in avatars as their photo.
export async function PATCH(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const update: { bio?: string; image?: string } = {};
  if (body.bio !== undefined) {
    const clean = String(body.bio ?? "").replace(/\s+/g, " ").trim();
    if (clean.length > 160) return NextResponse.json({ error: "Keep your bio under 160 characters" }, { status: 400 });
    update.bio = clean;
  }
  if (body.image !== undefined) {
    const n = avatarNumber(body.image);
    if (n === null) return NextResponse.json({ error: "Pick one of the avatars" }, { status: 400 });
    update.image = avatarToken(n);
  }
  await User.updateOne({ _id: viewer.id }, { $set: update });
  return NextResponse.json({ ...update, ...(update.image ? { image: resolveImage(update.image) } : {}) });
}
