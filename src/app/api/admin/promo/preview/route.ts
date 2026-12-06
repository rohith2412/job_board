import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aboutImage } from "@/lib/about-image";
import { ABOUT_POSTS } from "@/lib/promo-about";
import { noteImage } from "@/lib/promo";
import { aiTemplate, toDoc } from "@/lib/template-pages";

const ADMIN_EMAIL = "rohithra75@gmail.com";
export const maxDuration = 120;

// Previews autopilot's pictures without saving anything: ?kind=about&i=3 (a post about Reblet) or
// ?kind=template&topic=... (the AI makes the template; the picture is returned, the page isn't saved).
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const q = req.nextUrl.searchParams;
  if (q.get("kind") === "template") {
    const topic = q.get("topic") || "Campus placement prep plan";
    const made = await aiTemplate(topic);
    if (!made) return NextResponse.json({ error: "AI didn't make a usable template" }, { status: 502 });
    if (q.get("json")) return NextResponse.json(made);
    return noteImage({ title: topic, icon: made.icon, content: toDoc(made.blocks), updatedAt: new Date() });
  }
  const post = ABOUT_POSTS[Number(q.get("i")) || 0] ?? ABOUT_POSTS[0];
  return aboutImage(post);
}
