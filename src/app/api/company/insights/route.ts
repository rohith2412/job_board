import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";
import { Application } from "@/models/Application";
import { Visit } from "@/models/Visit";
import { AnalyticsEvent } from "@/models/AnalyticsEvent";

const DAYS = 30;

// How the signed-in employer's roles are doing over the last 30 days: page views and Apply clicks per role,
// and views, Apply clicks and applications per day. Counts only real visitors (not bots, not the site owner).
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const jobs = await SavedJob.find({ postedByEmail: session.user.email }).select("slug").lean();
  const slugs = jobs.map((j) => (j as { slug: string }).slug);
  const since = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000);
  since.setUTCHours(0, 0, 0, 0);

  const day = { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } };
  const real = { internal: { $ne: true }, human: { $ne: false } };

  const [views, clicks, apps] = slugs.length
    ? await Promise.all([
        Visit.aggregate<{ _id: { path: string; day: string }; n: number }>([
          { $match: { createdAt: { $gte: since }, path: { $in: slugs.map((s) => `/jobs/${s}`) }, ...real } },
          { $group: { _id: { path: "$path", day }, n: { $sum: 1 } } },
        ]),
        AnalyticsEvent.aggregate<{ _id: { slug: string; day: string }; n: number }>([
          { $match: { type: "apply_click", createdAt: { $gte: since }, jobSlug: { $in: slugs }, ...real } },
          { $group: { _id: { slug: "$jobSlug", day }, n: { $sum: 1 } } },
        ]),
        Application.aggregate<{ _id: string; n: number }>([
          { $match: { createdAt: { $gte: since }, jobSlug: { $in: slugs } } },
          { $group: { _id: day, n: { $sum: 1 } } },
        ]),
      ])
    : [[], [], []];

  const perJob: Record<string, { views: number; clicks: number }> = {};
  for (const s of slugs) perJob[s] = { views: 0, clicks: 0 };

  const daily: { date: string; views: number; clicks: number; applications: number }[] = [];
  const index: Record<string, number> = {};
  for (let i = 0; i <= DAYS; i++) {
    const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    index[d] = daily.length;
    daily.push({ date: d, views: 0, clicks: 0, applications: 0 });
  }

  for (const v of views) {
    const slug = v._id.path.slice("/jobs/".length);
    if (perJob[slug]) perJob[slug].views += v.n;
    if (index[v._id.day] !== undefined) daily[index[v._id.day]].views += v.n;
  }
  for (const c of clicks) {
    if (perJob[c._id.slug]) perJob[c._id.slug].clicks += c.n;
    if (index[c._id.day] !== undefined) daily[index[c._id.day]].clicks += c.n;
  }
  for (const a of apps) {
    if (index[a._id] !== undefined) daily[index[a._id]].applications += a.n;
  }

  return NextResponse.json({ days: DAYS, perJob, daily });
}
