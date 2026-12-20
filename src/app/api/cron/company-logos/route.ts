import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { fillMissingLogos } from "@/lib/career-pages/identity";

export const maxDuration = 300;

// Called every six hours (at :50, apart from the job checks at :20; new companies get a logo when their jobs are published): finds logos for published companies that have none,
// those with the most jobs first, for up to four minutes.
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectDB();
  return NextResponse.json(await fillMissingLogos({ deadline: Date.now() + 240_000 }));
}
