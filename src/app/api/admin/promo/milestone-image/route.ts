import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { milestoneImage, userGrowth } from "@/lib/milestone-image";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// The user-count card as a PNG, with today's numbers.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return milestoneImage(await userGrowth());
}
