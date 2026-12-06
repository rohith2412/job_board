import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { userCounts } from "@/lib/promo";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// How many real people have joined, for milestone posts.
export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await userCounts(), { headers: { "Cache-Control": "no-store" } });
}
