import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Takes someone off the "someone posted on Reblet" email list. The answer is the same whether or not the
// address has an account, so the form can't be used to find out who is on Reblet.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!email || email.length > 254 || !EMAIL.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  await connectDB();
  const exact = new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
  await User.updateOne({ email: exact }, { postEmailsOff: true });

  return NextResponse.json({ ok: true });
}
