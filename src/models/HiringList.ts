import mongoose, { Schema, models } from "mongoose";

// The hiring emails list as last put together (hiring-inboxes.ts), one record, squeezed small: the database sends about
// 90 KB a second, so reading everything it's made from takes many seconds and this takes about one.
export interface IHiringList {
  _id: string;
  list: Buffer;
  madeAt: Date;
  // Set while a running copy of the site is making a new one, so the others don't.
  claimedAt?: Date;
}

const HiringListSchema = new Schema<IHiringList>(
  { _id: { type: String, required: true }, list: { type: Buffer, required: true }, madeAt: { type: Date, required: true }, claimedAt: Date },
  { collection: "hiring_list", versionKey: false }
);

export const HiringList = models.HiringList || mongoose.model<IHiringList>("HiringList", HiringListSchema);
