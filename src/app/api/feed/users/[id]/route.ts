import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getViewer } from "@/lib/social";
import { loadProfile } from "@/lib/profile";

// Public profile: name, photo, bio, counts, and whether the viewer follows them.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/feed/users/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const found = await loadProfile(id, await getViewer());
  if (!found) return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  return NextResponse.json(found.profile, { headers: { "Cache-Control": "no-store" } });
}
