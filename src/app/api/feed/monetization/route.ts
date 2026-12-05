import { NextResponse, connection } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { FeedStat } from "@/models/FeedStat";
import { MONETIZATION, nextPayoutDate, type MonetizationStatus } from "@/lib/monetization";

const DAY = 86_400_000;
const key = (d: Date) => d.toISOString().slice(0, 10);

// The signed-in creator's progress toward payouts: post impressions and post views over the last 90 days.
// These come from the same counters as the analytics page, so bots, Reblet's own accounts and the
// creator's own views are already left out.
export async function GET() {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your monetization status." }, { status: 401 });
  await connectDB();

  const today = new Date(`${key(new Date())}T00:00:00Z`);
  const start = key(new Date(today.getTime() - (MONETIZATION.windowDays - 1) * DAY));
  const [sum] = await FeedStat.aggregate<{ impressions: number; views: number }>([
    { $match: { owner: new Types.ObjectId(viewer.id), kind: "post", day: { $gte: start } } },
    { $group: { _id: null, impressions: { $sum: "$impressions" }, views: { $sum: "$views" } } },
  ]);

  const { impressions, views } = MONETIZATION.requirements;
  const requirements = {
    impressions: { target: impressions, value: sum?.impressions ?? 0 },
    views: { target: views, value: sum?.views ?? 0 },
  };
  const body: MonetizationStatus = {
    eligible: requirements.impressions.value >= impressions && requirements.views.value >= views,
    nextPayout: nextPayoutDate(),
    requirements,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
