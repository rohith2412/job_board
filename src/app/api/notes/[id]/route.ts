import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { randomBytes } from "node:crypto";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import { cleanIcon, cleanMediaUrl, cleanTitle, readContent, SUMMARY_FIELDS, toSummary, type NoteDoc } from "@/lib/notes";
import { Note } from "@/models/Note";

const noStore = { headers: { "Cache-Control": "no-store" } };
const notFound = () => NextResponse.json({ error: "Page not found" }, { status: 404 });

type Link = { _id: Types.ObjectId; parent: Types.ObjectId | null; trashedAt?: Date };

// The page and every page nested under it, at any depth.
async function subtree(owner: string, rootId: string): Promise<Link[]> {
  const all = (await Note.find({ owner }).select("parent trashedAt").lean()) as unknown as Link[];
  const children = new Map<string, Link[]>();
  for (const n of all) {
    const key = n.parent ? String(n.parent) : "";
    const list = children.get(key);
    if (list) list.push(n);
    else children.set(key, [n]);
  }
  const root = all.find((n) => String(n._id) === rootId);
  if (!root) return [];
  const out: Link[] = [root];
  for (let i = 0; i < out.length; i++) out.push(...(children.get(String(out[i]._id)) ?? []));
  return out;
}

async function owned(id: string) {
  const viewer = await getViewer();
  if (!viewer) return { viewer: null, error: NextResponse.json({ error: "Sign in to see your notes" }, { status: 401 }) };
  if (!isValidObjectId(id)) return { viewer, error: notFound() };
  await connectDB();
  return { viewer, error: null };
}

// One page with its content.
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const { viewer, error } = await owned(id);
  if (error) return error;
  const note = (await Note.findOne({ _id: id, owner: viewer!.id }).select(`${SUMMARY_FIELDS} content rev`).lean()) as unknown as (NoteDoc & { rev?: number }) | null;
  if (!note) return notFound();
  return NextResponse.json({ note: toSummary(note), content: note.content ?? null, rev: note.rev ?? 0 }, noStore);
}

type Body = {
  title?: unknown;
  icon?: unknown;
  cover?: unknown;
  content?: unknown;
  parent?: unknown;
  order?: unknown;
  favorite?: unknown;
  fullWidth?: unknown;
  font?: unknown;
  smallText?: unknown;
  board?: unknown;
  rev?: unknown;
  tab?: unknown;
  shared?: unknown;
  trashed?: unknown;
};

// Saves a page's title, icon, cover, content or settings; moves it (`parent`, or null for the top level, and
// `order` among its siblings); shares it on the web or stops (`shared`); or brings it back from the trash
// (`trashed: false`) along with the pages that were deleted with it.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const { viewer, error } = await owned(id);
  if (error) return error;
  const owner = viewer!.id;
  const body = (await req.json().catch(() => ({}))) as Body;
  const note = (await Note.findOne({ _id: id, owner }).select(SUMMARY_FIELDS).lean()) as unknown as NoteDoc | null;
  if (!note) return notFound();

  if (body.trashed === false) {
    if (!note.trashedAt) return NextResponse.json({ note: toSummary(note) }, noStore);
    const batch = (await subtree(owner, id)).filter((n) => n.trashedAt && n.trashedAt.getTime() === note.trashedAt!.getTime());
    await Note.updateMany({ _id: { $in: batch.map((n) => n._id) }, owner }, { $unset: { trashedAt: 1 } });
    // A page whose parent is still in the trash (or gone) comes back at the top level.
    if (note.parent && !(await Note.exists({ _id: note.parent, owner, trashedAt: { $exists: false } }))) {
      await Note.updateOne({ _id: id, owner }, { $set: { parent: null } });
    }
    const rows = (await Note.find({ _id: { $in: batch.map((n) => n._id) } }).select(SUMMARY_FIELDS).lean()) as unknown as NoteDoc[];
    return NextResponse.json({ restored: rows.map(toSummary) }, noStore);
  }

  if (note.trashedAt) return NextResponse.json({ error: "Restore this page from the trash to edit it" }, { status: 400 });

  const set: Record<string, unknown> = {};
  if (body.title !== undefined) {
    const title = cleanTitle(body.title);
    if (title === null) return NextResponse.json({ error: "Invalid title" }, { status: 400 });
    set.title = title;
  }
  if (body.icon !== undefined) {
    const icon = cleanIcon(body.icon);
    if (icon === null) return NextResponse.json({ error: "Pick an emoji for the icon" }, { status: 400 });
    set.icon = icon;
  }
  if (body.cover !== undefined) {
    const cover = cleanMediaUrl(body.cover);
    if (cover === null) return NextResponse.json({ error: "Upload a photo for the cover" }, { status: 400 });
    set.cover = cover;
  }
  for (const key of ["favorite", "fullWidth", "smallText", "board"] as const) {
    if (typeof body[key] === "boolean") set[key] = body[key];
  }
  if (body.font === "sans" || body.font === "serif" || body.font === "mono") set.font = body.font;
  if (typeof body.order === "number" && Number.isFinite(body.order)) set.order = body.order;
  if (typeof body.shared === "boolean") {
    set.shared = body.shared;
    // The link stays the same when a page is shared again.
    if (body.shared && !note.shareId) set.shareId = randomBytes(12).toString("base64url");
  }
  if (body.content !== undefined) {
    const content = readContent(body.content);
    if (!content) return NextResponse.json({ error: "This page is too long to save. Split it into a few pages." }, { status: 400 });
    set.content = content.content;
    set.text = content.text;
  }
  if (body.parent !== undefined) {
    if (body.parent === null) set.parent = null;
    else {
      if (typeof body.parent !== "string" || !isValidObjectId(body.parent)) return notFound();
      // A page can't move inside itself or one of its own sub-pages.
      if ((await subtree(owner, id)).some((n) => String(n._id) === body.parent)) {
        return NextResponse.json({ error: "A page can't go inside itself" }, { status: 400 });
      }
      if (!(await Note.exists({ _id: body.parent, owner, trashedAt: { $exists: false } }))) return notFound();
      set.parent = body.parent;
      if (set.order === undefined) set.order = Date.now();
    }
  }
  if (!Object.keys(set).length) return NextResponse.json({ note: toSummary(note) }, noStore);

  // Content saved from a tab that started from an older copy is refused when another tab has saved since,
  // so it can't wipe out that work. The same tab's own saves always go through.
  const filter: Record<string, unknown> = { _id: id, owner };
  const update: Record<string, unknown> = { $set: set };
  if (set.content !== undefined) {
    const tab = typeof body.tab === "string" && body.tab.length <= 64 ? body.tab : "";
    if (typeof body.rev === "number" && Number.isInteger(body.rev) && tab) {
      filter.$or = [{ rev: body.rev }, { revBy: tab }, ...(body.rev === 0 ? [{ rev: { $exists: false } }] : [])];
    }
    set.revBy = tab;
    update.$inc = { rev: 1 };
  }
  const updated = (await Note.findOneAndUpdate(filter, update, { returnDocument: "after", projection: `${SUMMARY_FIELDS} rev` }).lean()) as unknown as (NoteDoc & { rev?: number }) | null;
  if (!updated) {
    if (filter.$or && (await Note.exists({ _id: id, owner }))) {
      return NextResponse.json({ error: "This page was changed in another tab", conflict: true }, { status: 409, ...noStore });
    }
    return notFound();
  }
  return NextResponse.json({ note: toSummary(updated), rev: updated.rev ?? 0 }, noStore);
}

// Moves a page and everything inside it to the trash. A page already in the trash is deleted for good,
// with everything inside it.
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/notes/[id]">) {
  await connection();
  const { id } = await ctx.params;
  const { viewer, error } = await owned(id);
  if (error) return error;
  const owner = viewer!.id;
  const pages = await subtree(owner, id);
  if (!pages.length) return notFound();

  if (pages[0].trashedAt) {
    await Note.deleteMany({ _id: { $in: pages.map((n) => n._id) }, owner });
    return NextResponse.json({ deleted: pages.map((n) => String(n._id)) }, noStore);
  }
  const at = new Date();
  const moving = pages.filter((n) => !n.trashedAt);
  await Note.updateMany({ _id: { $in: moving.map((n) => n._id) }, owner }, { $set: { trashedAt: at } });
  return NextResponse.json({ trashed: moving.map((n) => String(n._id)), trashedAt: at.toISOString() }, noStore);
}
