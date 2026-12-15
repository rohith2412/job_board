import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// One page of jobs for the admin panel, newest first, optionally matching a title or company. With limit=0, just
// the total. (Sending all 13,000+ jobs at once made the admin panel slow to open.)
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email || session.user.email !== ADMIN_EMAIL) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const params = req.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const limit = Math.min(200, Math.max(0, Number(params.get("limit") ?? 50) || 0));
  const skip = Math.max(0, Number(params.get("skip") ?? 0) || 0);
  const words = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const filter = q ? { $or: [{ title: words }, { company: words }] } : {};

  const [jobs, total] = await Promise.all([
    limit
      ? SavedJob.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).select("slug title company location experienceType featured createdAt").lean()
      : [],
    q ? (skip ? null : SavedJob.countDocuments(filter)) : SavedJob.estimatedDocumentCount(),
  ]);

  return NextResponse.json({ jobs: JSON.parse(JSON.stringify(jobs)), total }, { headers: { "Cache-Control": "no-store" } });
}
