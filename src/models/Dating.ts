import mongoose, { Schema, models, type Types } from "mongoose";

// Anonymous 1-on-1 chat on /dating. Nobody has to sign up: a random token in a cookie is the visitor. Everything
// is kept: each visitor (with their account when signed in, IP address and approximate location), every chat
// (with a snapshot of both people) and every message. The person you chat with only ever sees your country.

export type DatingGender = "male" | "female";
export type DatingStatus = "idle" | "waiting" | "matching" | "chatting";

export const DATING_TEXT_MAX = 500;

export interface IDatingSession {
  _id: string; // sha256 of the cookie token, so the stored id cannot be used as a cookie
  gender: DatingGender;
  // Set when the visitor is signed in; signed-out visitors are stored too, just without an account.
  userId: string | null;
  userName: string;
  userEmail: string;
  country: string; // ISO code from Vercel's IP lookup; "" when unknown
  region: string;
  city: string;
  ip: string;
  ipHash: string;
  status: DatingStatus;
  matchingAt?: Date;
  waitingSince?: Date;
  chatId: Types.ObjectId | null;
  lastChatId: Types.ObjectId | null;
  lastPartner: string | null;
  lastPartnerAt?: Date;
  startsWindow?: Date;
  startsCount: number;
  msgWindow?: Date;
  msgCount: number;
  lastSeen: Date;
  createdAt: Date;
}

const DatingSessionSchema = new Schema<IDatingSession>(
  {
    _id: { type: String, required: true },
    gender: { type: String, enum: ["male", "female"], required: true },
    userId: { type: String, default: null },
    userName: { type: String, default: "" },
    userEmail: { type: String, default: "" },
    country: { type: String, default: "" },
    region: { type: String, default: "" },
    city: { type: String, default: "" },
    ip: { type: String, default: "" },
    ipHash: { type: String, default: "" },
    status: { type: String, enum: ["idle", "waiting", "matching", "chatting"], default: "idle" },
    matchingAt: { type: Date },
    waitingSince: { type: Date },
    chatId: { type: Schema.Types.ObjectId, default: null },
    lastChatId: { type: Schema.Types.ObjectId, default: null },
    lastPartner: { type: String, default: null },
    lastPartnerAt: { type: Date },
    startsWindow: { type: Date },
    startsCount: { type: Number, default: 0 },
    msgWindow: { type: Date },
    msgCount: { type: Number, default: 0 },
    lastSeen: { type: Date, default: () => new Date() },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

DatingSessionSchema.index({ status: 1, gender: 1, country: 1, waitingSince: 1 });
DatingSessionSchema.index({ ipHash: 1, createdAt: -1 });
DatingSessionSchema.index({ lastSeen: -1 });
DatingSessionSchema.index({ userId: 1 });

// Who each person was when the chat started, so a chat still says who was in it after they come back as
// someone else (signed in, from another place).
export interface DatingPerson {
  session: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  gender: DatingGender;
  country: string;
  region: string;
  city: string;
  ip: string;
}

export interface IDatingChat {
  _id: Types.ObjectId;
  a: string;
  b: string;
  people: DatingPerson[];
  endedAt: Date | null;
  endedBy: string | null;
  createdAt: Date;
}

const DatingChatSchema = new Schema<IDatingChat>(
  {
    a: { type: String, required: true },
    b: { type: String, required: true },
    people: [
      {
        _id: false,
        session: String,
        userId: { type: String, default: null },
        userName: String,
        userEmail: String,
        gender: String,
        country: String,
        region: String,
        city: String,
        ip: String,
      },
    ],
    endedAt: { type: Date, default: null },
    endedBy: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

DatingChatSchema.index({ a: 1, createdAt: -1 });
DatingChatSchema.index({ b: 1, createdAt: -1 });
DatingChatSchema.index({ "people.userId": 1 });

// Every message is kept, also after the chat ends.
export interface IDatingMessage {
  _id: Types.ObjectId;
  chatId: Types.ObjectId;
  from: string;
  text: string;
  createdAt: Date;
}

const DatingMessageSchema = new Schema<IDatingMessage>(
  {
    chatId: { type: Schema.Types.ObjectId, required: true },
    from: { type: String, required: true },
    text: { type: String, required: true, maxlength: DATING_TEXT_MAX },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

DatingMessageSchema.index({ chatId: 1, _id: 1 });
DatingMessageSchema.index({ from: 1, createdAt: -1 });

// A report keeps the reported person's last messages as evidence, and blocks them after several reports.
export interface IDatingReport {
  chatId: Types.ObjectId | null;
  reporter: string;
  reported: string;
  reportedIpHash: string;
  reason: string;
  messages: { fromReported: boolean; text: string }[];
  createdAt: Date;
}

const DatingReportSchema = new Schema<IDatingReport>(
  {
    chatId: { type: Schema.Types.ObjectId, default: null },
    reporter: { type: String, required: true },
    reported: { type: String, required: true },
    reportedIpHash: { type: String, default: "" },
    reason: { type: String, default: "" },
    messages: [{ _id: false, fromReported: Boolean, text: String }],
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

DatingReportSchema.index({ reportedIpHash: 1, createdAt: -1 });
DatingReportSchema.index({ createdAt: -1 });

export const DatingSession = models.DatingSession || mongoose.model<IDatingSession>("DatingSession", DatingSessionSchema);
export const DatingChat = models.DatingChat || mongoose.model<IDatingChat>("DatingChat", DatingChatSchema);
export const DatingMessage = models.DatingMessage || mongoose.model<IDatingMessage>("DatingMessage", DatingMessageSchema);
export const DatingReport = models.DatingReport || mongoose.model<IDatingReport>("DatingReport", DatingReportSchema);
