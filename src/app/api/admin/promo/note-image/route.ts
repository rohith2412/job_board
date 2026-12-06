import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import type { JSONContent } from "@tiptap/core";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { noteImage } from "@/lib/promo";
import { Note } from "@/models/Note";

const ADMIN_EMAIL = "rohithra75@gmail.com";

// One of your own notes pages, drawn like a screenshot of the app, as a PNG.
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.email !== ADMIN_EMAIL) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const viewer = await getViewer();
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!viewer || !isValidObjectId(id)) return NextResponse.json({ error: "Page not found" }, { status: 404 });
  await connectDB();
  const note = (await Note.findOne({ _id: id, owner: viewer.id, trashedAt: { $exists: false } })
    .select("title icon content updatedAt")
    .lean()) as unknown as { title: string; icon: string; content: JSONContent | null; updatedAt: Date } | null;
  if (!note) return NextResponse.json({ error: "Page not found" }, { status: 404 });
  return noteImage(note);
}
