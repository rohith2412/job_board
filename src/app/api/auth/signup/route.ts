import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { REBLET_ACCOUNT_EMAIL } from "@/lib/social";
import { signupSourceOf } from "@/lib/signup-source";

export async function POST(req: NextRequest) {
  // `from` is the page the person was on when they chose to sign up (the login page's callbackUrl).
  const { name, email, password, from } = await req.json();

  if (!name || !email || !password) {
    return NextResponse.json(
      { error: "All fields are required" },
      { status: 400 }
    );
  }

  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const normalized = String(email).trim().toLowerCase();
  // Reblet's own and AI accounts live on reblet.com and its subdomains.
  if (normalized === REBLET_ACCOUNT_EMAIL || /@([a-z0-9-]+\.)*reblet\.com$/.test(normalized)) {
    return NextResponse.json({ error: "This email can't be used to sign up" }, { status: 403 });
  }

  await connectDB();

  // Never attach a password to an account that already exists: without proof of owning the inbox,
  // that would let anyone take over a Google-created account by signing up with its email.
  if (await User.exists({ email })) {
    return NextResponse.json(
      { error: "An account with this email already exists. Sign in with Google or your password instead." },
      { status: 409 }
    );
  }

  const hashed = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email,
    password: hashed,
    image: "",
    signupSource: signupSourceOf(typeof from === "string" ? from : null),
  });

  return NextResponse.json({ success: true });
}
