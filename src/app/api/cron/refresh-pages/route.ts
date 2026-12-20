import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

// Called by the job runner on the Mac (scripts/local-jobs.mjs) at the end of a run: refreshes the pages its changes
// touched (new and closed jobs, new logos), which it can't do itself since it isn't part of the site.
// Body: { paths: string[], tags: string[] }.
export async function POST(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { paths?: unknown; tags?: unknown };
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length < 300) : []);
  // Only the site's own pages, and a sane number per call (the runner sends them in batches).
  const paths = list(body.paths).filter((p) => p.startsWith("/")).slice(0, 2000);
  const tags = list(body.tags).slice(0, 2000);
  for (const p of paths) revalidatePath(p);
  for (const t of tags) revalidateTag(t, "max");
  return NextResponse.json({ paths: paths.length, tags: tags.length });
}
