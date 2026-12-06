import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { layoutDesign, readSpec } from "@/lib/design-drawing";
import { aiDesignSpec, createDesignPage, updateDesignPage } from "@/lib/design-pages";
import { designImage } from "@/lib/design-image";

const ADMIN_EMAIL = "rohithra75@gmail.com";

export const maxDuration = 120;

// Makes a system design drawing from a spec, or asks AI for one when given a topic. With `save` it becomes a shared
// page in the admin's notes; without, the picture autopilot would post comes back as a PNG, as a preview.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { spec?: unknown; topic?: unknown; icon?: unknown; save?: unknown; id?: unknown };
  const spec = body.spec ? readSpec(body.spec) : typeof body.topic === "string" && body.topic.trim() ? await aiDesignSpec(body.topic.trim().slice(0, 60)) : null;
  if (!spec) return NextResponse.json({ error: "That design couldn't be drawn" }, { status: 400 });
  if (!body.save) return designImage(layoutDesign(spec));
  // With an id, the page is redrawn in place and keeps its link.
  if (typeof body.id === "string" && /^[a-f0-9]{24}$/.test(body.id)) return NextResponse.json({ ...(await updateDesignPage(body.id, spec)), spec });
  const icon = typeof body.icon === "string" ? body.icon.slice(0, 16) : undefined;
  return NextResponse.json({ ...(await createDesignPage(spec, icon)), spec });
}
