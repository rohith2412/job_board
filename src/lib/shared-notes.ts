import { cache } from "react";
import { connection } from "next/server";
import { type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { resolveImage } from "@/lib/avatars";
import { Note } from "@/models/Note";
import { User } from "@/models/User";

export type SharedPage = {
  id: string;
  title: string;
  icon: string;
  cover: string;
  font: "sans" | "serif" | "mono";
  fullWidth: boolean;
  smallText: boolean;
  // A drawing page: the whole page is one drawing.
  board: boolean;
  content: unknown;
  text: string;
  updatedAt: string;
};

export type SharedLink = { id: string; title: string; icon: string };

type Row = {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  parent: Types.ObjectId | null;
  title: string;
  icon: string;
  cover?: string;
  font?: "sans" | "serif" | "mono";
  fullWidth?: boolean;
  smallText?: boolean;
  board?: boolean;
  content?: unknown;
  text?: string;
  updatedAt: Date;
  shareId?: string;
  shared?: boolean;
  trashedAt?: Date;
};

// A shared page, or one of the pages inside it, as anyone with the link sees it. Null when the link is wrong,
// sharing was turned off, or the page is in the trash.
//   trail: the pages from the shared page down to this one, for the breadcrumbs
//   pages: the titles of every page inside the shared one, for links to sub-pages
export const getSharedPage = cache(async (shareId: string, pageId?: string) => {
  await connection();
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(shareId)) return null;
  await connectDB();
  const root = (await Note.findOne({ shareId, shared: true, trashedAt: { $exists: false } }).select("owner").lean()) as unknown as Row | null;
  if (!root) return null;

  // The owner's live pages, to find what's inside the shared page.
  const all = (await Note.find({ owner: root.owner, trashedAt: { $exists: false } }).select("parent title icon").lean()) as unknown as Row[];
  const byId = new Map(all.map((n) => [String(n._id), n]));
  const inside = new Set<string>([String(root._id)]);
  const children = new Map<string, Row[]>();
  for (const n of all) {
    const key = n.parent ? String(n.parent) : "";
    const list = children.get(key);
    if (list) list.push(n);
    else children.set(key, [n]);
  }
  const queue = [String(root._id)];
  while (queue.length) {
    for (const c of children.get(queue.shift()!) ?? []) {
      const cid = String(c._id);
      if (inside.has(cid)) continue;
      inside.add(cid);
      queue.push(cid);
    }
  }

  const id = pageId ?? String(root._id);
  if (!inside.has(id)) return null;
  const [doc, owner] = await Promise.all([
    Note.findById(id).select("parent title icon cover font fullWidth smallText board content text updatedAt").lean() as unknown as Promise<Row | null>,
    User.findById(root.owner).select("name image").lean() as unknown as Promise<{ name?: string; image?: string } | null>,
  ]);
  if (!doc) return null;

  const trail: SharedLink[] = [];
  let cur: Row | undefined = byId.get(id);
  while (cur && trail.length < 50) {
    trail.unshift({ id: String(cur._id), title: cur.title, icon: cur.icon });
    if (String(cur._id) === String(root._id)) break;
    cur = cur.parent ? byId.get(String(cur.parent)) : undefined;
  }

  const page: SharedPage = {
    id,
    title: doc.title,
    icon: doc.icon,
    cover: doc.cover ?? "",
    font: doc.font ?? "sans",
    fullWidth: Boolean(doc.fullWidth),
    smallText: Boolean(doc.smallText),
    board: Boolean(doc.board),
    content: doc.content ?? null,
    text: doc.text ?? "",
    updatedAt: doc.updatedAt.toISOString(),
  };
  const pages: Record<string, SharedLink> = {};
  for (const pid of inside) {
    const n = byId.get(pid);
    if (n) pages[pid] = { id: pid, title: n.title, icon: n.icon };
  }
  return {
    rootId: String(root._id),
    page,
    trail,
    pages,
    owner: { name: owner?.name || "A Reblet member", image: resolveImage(owner?.image) },
  };
});
