import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { BOARD_DOC } from "@/lib/notes-schema";
import { cleanIcon, cleanMediaUrl, cleanTitle, readContent, SUMMARY_FIELDS, toSummary, type NoteDoc } from "@/lib/notes";
import { Note, NOTES_PER_USER } from "@/models/Note";

const noStore = { headers: { "Cache-Control": "no-store" } };

// Every page in your notes, without their content (the sidebar's tree and the trash).
// ?q=<text> instead finds pages whose title or text contains it, with a line of the matching text.
export async function GET(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to see your notes" }, { status: 401 });
  await connectDB();

  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 80);
  if (q) {
    const pattern = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rows = (await Note.find({
      owner: viewer.id,
      trashedAt: { $exists: false },
      $or: [{ title: { $regex: pattern, $options: "i" } }, { text: { $regex: pattern, $options: "i" } }],
    })
      .sort({ updatedAt: -1 })
      .limit(30)
      .select("title icon text")
      .lean()) as unknown as { _id: string; title: string; icon: string; text: string }[];
    const lower = q.toLowerCase();
    return NextResponse.json(
      {
        results: rows.map((r) => ({
          id: String(r._id),
          title: r.title,
          icon: r.icon,
          snippet: r.text.split("\n").find((l) => l.toLowerCase().includes(lower))?.slice(0, 160) ?? "",
        })),
      },
      noStore
    );
  }

  const rows = (await Note.find({ owner: viewer.id }).sort({ order: 1, _id: 1 }).select(SUMMARY_FIELDS).lean()) as unknown as NoteDoc[];
  return NextResponse.json({ notes: rows.map(toSummary) }, noStore);
}

// A new page, at the top level or inside `parent`, at the end of its siblings. Templates and copies send
// their title, icon and content along.
export async function POST(req: NextRequest) {
  await connection();
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ error: "Sign in to write notes" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { parent?: unknown; title?: unknown; icon?: unknown; cover?: unknown; content?: unknown; board?: unknown };
  await connectDB();

  let parent: string | null = null;
  if (body.parent != null) {
    if (typeof body.parent !== "string" || !isValidObjectId(body.parent)) return NextResponse.json({ error: "Page not found" }, { status: 404 });
    if (!(await Note.exists({ _id: body.parent, owner: viewer.id, trashedAt: { $exists: false } }))) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    parent = body.parent;
  }
  if ((await Note.countDocuments({ owner: viewer.id })) >= NOTES_PER_USER) {
    return NextResponse.json({ error: `You can have up to ${NOTES_PER_USER} pages. Empty the trash or delete some to make room.` }, { status: 400 });
  }

  const board = body.board === true;
  // A drawing page starts as a document holding one empty drawing.
  const content = board ? readContent(BOARD_DOC) : body.content === undefined ? null : readContent(body.content);
  if (body.content !== undefined && !content) return NextResponse.json({ error: "That page is too long" }, { status: 400 });
  const note = await Note.create({
    owner: viewer.id,
    parent,
    title: cleanTitle(body.title) ?? "",
    icon: cleanIcon(body.icon) ?? "",
    cover: cleanMediaUrl(body.cover) ?? "",
    content: content?.content ?? null,
    text: content?.text ?? "",
    board,
    order: Date.now(),
  });
  return NextResponse.json({ note: toSummary(note.toObject() as NoteDoc) }, { status: 201, ...noStore });
}
