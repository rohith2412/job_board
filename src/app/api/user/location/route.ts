import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { visitorPlace } from "@/lib/visitor";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { city, country, region } = visitorPlace(req.headers);

  if (!city && !country) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  await connectDB();
  await User.updateOne(
    { email: session.user.email },
    {
      lastLoginCity: city,
      lastLoginCountry: country,
      lastLoginRegion: region,
    }
  );

  return NextResponse.json({ ok: true });
}
