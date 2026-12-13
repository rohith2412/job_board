import { NextRequest, NextResponse, connection } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { FeedStat } from "@/models/FeedStat";
import { Post } from "@/models/Post";
import { MONETIZATION, addDays, nextPayoutDate, streaks, type MonetizationStatus } from "@/lib/monetization";

const DAY = 86_400_000;
const key = (d: Date) => d.toISOString().slice(0, 10);

// A timezone name from the browser, if it's a real one; days are counted in it.
function timeZone(raw: string | null) {
  if (!raw || raw.length > 64) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: raw });
    return raw;
  } catch {
    return "UTC";
  }
}

// The signed-in creator's progress toward payouts over the last 90 days: post impressions, and the longest run of
// days in a row they posted (?tz= is their timezone). Impressions come from the same counters as the analytics
// page, so bots, Reblet's own accounts and the creator's own views are already left out.
export async function GET(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your monetization status." }, { status: 401 });
  await connectDB();

  const today = new Date(`${key(new Date())}T00:00:00Z`);
  const start = key(new Date(today.getTime() - (MONETIZATION.windowDays - 1) * DAY));
  const tz = timeZone(req.nextUrl.searchParams.get("tz"));
  const localToday = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [[sum], days] = await Promise.all([
    FeedStat.aggregate<{ impressions: number }>([
      { $match: { owner: new Types.ObjectId(viewer.id), kind: "post", day: { $gte: start } } },
      { $group: { _id: null, impressions: { $sum: "$impressions" } } },
    ]),
    Post.aggregate<{ _id: string; n: number }>([
      // A day of slack either side covers any timezone; the day key below decides which day each post falls on.
      { $match: { author: new Types.ObjectId(viewer.id), createdAt: { $gte: new Date(Date.parse(`${addDays(localToday, -MONETIZATION.calendarDays)}T00:00:00Z`)) } } },
      { $group: { _id: { $dateToString: { date: "$createdAt", format: "%Y-%m-%d", timezone: tz } }, n: { $sum: 1 } } },
    ]),
  ]);
  const first = addDays(localToday, -(MONETIZATION.calendarDays - 1));
  const calendar = Object.fromEntries(days.filter((d) => d._id >= first && d._id <= localToday).map((d) => [d._id, d.n]));
  const run = streaks(calendar, localToday, MONETIZATION.windowDays);

  const { impressions, streak } = MONETIZATION.requirements;
  const requirements = {
    impressions: { target: impressions, value: sum?.impressions ?? 0 },
    streak: { target: streak, value: run.best },
  };
  const body: MonetizationStatus = {
    eligible: requirements.impressions.value >= impressions && requirements.streak.value >= streak,
    nextPayout: nextPayoutDate(),
    requirements,
    calendar,
    today: localToday,
    currentStreak: run.current,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
