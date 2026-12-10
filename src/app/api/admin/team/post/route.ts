import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { createPost } from "@/lib/create-post";
import { isTeamEmail } from "@/lib/social";
import { User } from "@/models/User";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// Post to the feed as a Team account: the same form as the feed composer ("text", "photos", "topic") plus
// "accountId". The post shows the account's name with its Team label.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid post" }, { status: 400 });
  }
  const accountId = String(form.get("accountId") ?? "");
  if (!isValidObjectId(accountId)) return NextResponse.json({ error: "Pick an account" }, { status: 400 });
  await connectDB();
  const account = (await User.findById(accountId).select("email").lean()) as { email: string } | null;
  if (!account || !isTeamEmail(account.email)) return NextResponse.json({ error: "Pick a Team account" }, { status: 400 });

  const created = await createPost(accountId, form);
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: created.status });
  return NextResponse.json({ id: String(created.post._id) });
}
