import mongoose, { Schema, models, type Types } from "mongoose";

// A page in someone's notes. Pages nest under other pages, like folders, through `parent`.
// `content` is the editor's document (TipTap JSON); `text` is its plain text, kept for search.
// Deleting moves a page and everything under it to the trash (`trashedAt`, the same time for the whole batch);
// the trash empties itself after 30 days.
// A drawing page (`board`) is one Excalidraw drawing that fills the page; its content is a document holding
// just that drawing, so turning it back into a normal page keeps the drawing as a block.
// A shared page (`shared`) can be read by anyone at /n/<shareId>, along with the pages inside it.
export interface INote {
  owner: Types.ObjectId;
  parent: Types.ObjectId | null;
  title: string;
  icon: string;
  cover: string;
  content: unknown;
  text: string;
  order: number;
  favorite: boolean;
  fullWidth: boolean;
  font: "sans" | "serif" | "mono";
  smallText: boolean;
  board: boolean;
  // Counts content saves, and which open tab made the last one, so a tab holding an older copy can't
  // overwrite newer work from another tab.
  rev: number;
  revBy: string;
  shared: boolean;
  shareId?: string;
  trashedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const NOTE_TITLE_MAX = 200;
export const NOTE_TEXT_MAX = 20_000;
export const NOTE_CONTENT_MAX_BYTES = 600_000;
export const NOTES_PER_USER = 2000;
export const TRASH_DAYS = 30;

const NoteSchema = new Schema<INote>(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: Schema.Types.ObjectId, ref: "Note", default: null },
    title: { type: String, default: "", maxlength: NOTE_TITLE_MAX },
    icon: { type: String, default: "", maxlength: 16 },
    cover: { type: String, default: "" },
    content: { type: Schema.Types.Mixed, default: null },
    text: { type: String, default: "" },
    order: { type: Number, default: 0 },
    favorite: { type: Boolean, default: false },
    fullWidth: { type: Boolean, default: false },
    font: { type: String, enum: ["sans", "serif", "mono"], default: "sans" },
    smallText: { type: Boolean, default: false },
    board: { type: Boolean, default: false },
    rev: { type: Number, default: 0 },
    revBy: { type: String, default: "" },
    shared: { type: Boolean, default: false },
    shareId: { type: String },
    trashedAt: { type: Date },
  },
  { timestamps: true, minimize: false }
);

NoteSchema.index({ owner: 1, trashedAt: 1, order: 1 });
NoteSchema.index({ owner: 1, parent: 1 });
NoteSchema.index({ shareId: 1 }, { unique: true, sparse: true });
// Pages without trashedAt are never removed by this index.
NoteSchema.index({ trashedAt: 1 }, { expireAfterSeconds: TRASH_DAYS * 86_400 });

// In development a hot reload keeps the first compiled model, so a schema change replaces it.
if (models.Note && !models.Note.schema.path("revBy")) delete mongoose.models.Note;
export const Note = models.Note || mongoose.model<INote>("Note", NoteSchema);
