import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recapImage, weeklyRecap } from "@/lib/promo";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// The weekly recap card as a PNG, with the last seven days' numbers: what a recap slot will post.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return recapImage(await weeklyRecap());
}
