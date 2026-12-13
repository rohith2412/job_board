import { NextRequest, NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { Types, isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { getViewer } from "@/lib/social";
import {
  DATING_TEXT_MAX,
  DatingChat,
  DatingMessage,
  DatingReport,
  DatingSession,
  type DatingGender,
  type DatingPerson,
  type IDatingChat,
  type IDatingMessage,
  type IDatingSession,
} from "@/models/Dating";

// Anonymous 1-on-1 chat for /dating. The page polls GET for its state (which also matches waiting people)
// and POSTs actions: start (or next), leave, message and report. Everything is stored (see models/Dating.ts);
// the other person is only ever told your country and who you're looking for.

const COOKIE = "rb_dating";
const ALIVE_MS = 10_000; // only people who polled this recently get matched
const GONE_MS = 30_000; // a partner silent this long has left
const STUCK_MS = 10_000; // a half-finished match older than this is undone
const REMATCH_MS = 60_000; // after a chat, the same two people are not paired again this soon
const ONLINE_MS = 30_000;
const STARTS_PER_WINDOW = 60; // starts and "next"s per 10 minutes
const MSGS_PER_WINDOW = 20; // messages per 10 seconds
const SESSIONS_PER_IP_HOUR = 30;
const REPORTS_TO_BLOCK = 3; // reports from different people in a day block that connection for the day

type Session = IDatingSession;
type PublicMessage = { id: string; text: string; mine: boolean };
type State =
  | { status: "idle" | "waiting"; online: number }
  | { status: "chatting"; online: number; partner: { country: string; gender: DatingGender }; messages: PublicMessage[] }
  | { status: "ended"; online: number; endedBy: "you" | "them" };

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const ago = (ms: number) => new Date(Date.now() - ms);

function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
}

const isCountry = (c: unknown): c is string => typeof c === "string" && /^[A-Z]{2}$/.test(c);
let devCountry: Promise<string> | null = null;

// Vercel adds the visitor's approximate region and city from their IP address; they're stored, never shown.
function ipPlace(req: NextRequest) {
  const decode = (v: string | null) => {
    try {
      return decodeURIComponent(v || "").slice(0, 80);
    } catch {
      return "";
    }
  };
  return { region: decode(req.headers.get("x-vercel-ip-country-region")), city: decode(req.headers.get("x-vercel-ip-city")) };
}

// Vercel adds the visitor's country from their IP address. Local dev has no Vercel in front of it, so there
// it asks country.is (free, no key) for this machine's country once, so flags show while testing.
async function ipCountry(req: NextRequest) {
  const country = (req.headers.get("x-vercel-ip-country") || "").toUpperCase();
  if (isCountry(country)) return country;
  if (process.env.NODE_ENV === "production") return "";
  devCountry ??= fetch("https://api.country.is/", { signal: AbortSignal.timeout(3000) })
    .then((r) => r.json())
    .then((d: { country?: unknown }) => (isCountry(d?.country) ? d.country : ""))
    .catch(() => {
      devCountry = null;
      return "";
    });
  return devCountry;
}

async function currentSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return (await DatingSession.findById(sha(token)).lean()) as Session | null;
}

async function onlineCount() {
  return DatingSession.countDocuments({ lastSeen: { $gte: ago(ONLINE_MS) }, status: { $ne: "idle" } });
}

// Ends a chat once. Its messages are kept.
async function endChat(chatId: Types.ObjectId, by: string) {
  await DatingChat.updateOne({ _id: chatId, endedAt: null }, { $set: { endedAt: new Date(), endedBy: by } });
}

const PERSON_FIELDS = "gender userId userName userEmail country region city ip";
const person = (s: Session): DatingPerson => ({
  session: s._id,
  userId: s.userId ?? null,
  userName: s.userName ?? "",
  userEmail: s.userEmail ?? "",
  gender: s.gender,
  country: s.country ?? "",
  region: s.region ?? "",
  city: s.city ?? "",
  ip: s.ip ?? "",
});

// Pairs a waiting person with someone of the opposite sex, preferring their own country. The person
// moves themself out of "waiting" first, so two people matching at once can never both claim each other.
async function tryMatch(me: Session) {
  const now = new Date();
  const claimed = await DatingSession.updateOne(
    { _id: me._id, $or: [{ status: "waiting" }, { status: "matching", matchingAt: { $lt: ago(STUCK_MS) } }] },
    { $set: { status: "matching", matchingAt: now } }
  );
  if (!claimed.modifiedCount) return;

  // Never pair someone again with a person they reported.
  const exclude: string[] = [me._id, ...((await DatingReport.distinct("reported", { reporter: me._id })) as string[])];
  if (me.lastPartner && me.lastPartnerAt && me.lastPartnerAt > ago(REMATCH_MS)) exclude.push(me.lastPartner);
  const base = { status: "waiting", gender: me.gender === "male" ? "female" : "male", lastSeen: { $gte: ago(ALIVE_MS) }, _id: { $nin: exclude } };
  const chatId = new Types.ObjectId();
  const claim = async (filter: object) =>
    (await DatingSession.findOneAndUpdate(filter, { $set: { status: "chatting", chatId, matchingAt: now } }, { sort: { waitingSince: 1 } })
      .select(PERSON_FIELDS)
      .lean()) as Session | null;

  const partner = (me.country ? await claim({ ...base, country: me.country }) : null) ?? (await claim(base));
  if (!partner) {
    await DatingSession.updateOne({ _id: me._id, status: "matching" }, { $set: { status: "waiting" } });
    return;
  }
  await DatingChat.create({ _id: chatId, a: me._id, b: partner._id, people: [person(me), person(partner)] });
  await Promise.all([
    DatingSession.updateOne({ _id: me._id }, { $set: { status: "chatting", chatId, lastPartner: partner._id, lastPartnerAt: now } }),
    DatingSession.updateOne({ _id: partner._id }, { $set: { lastPartner: me._id, lastPartnerAt: now } }),
  ]);
}

async function chatState(me: Session, after: string | null, online: number): Promise<State> {
  const chat = me.chatId ? ((await DatingChat.findById(me.chatId).lean()) as IDatingChat | null) : null;
  if (!chat) {
    // The matcher is still creating the chat; if it never does, go back to waiting.
    if (!me.matchingAt || me.matchingAt < ago(STUCK_MS)) {
      await DatingSession.updateOne({ _id: me._id, chatId: me.chatId }, { $set: { status: "waiting", chatId: null, waitingSince: new Date() } });
    }
    return { status: "waiting", online };
  }
  const partnerId = chat.a === me._id ? chat.b : chat.a;
  const partner = chat.endedAt
    ? null
    : ((await DatingSession.findById(partnerId).select("gender country lastSeen").lean()) as Session | null);
  if (chat.endedAt || !partner || partner.lastSeen < ago(GONE_MS)) {
    if (!chat.endedAt) await endChat(chat._id, partnerId);
    await DatingSession.updateOne({ _id: me._id, chatId: chat._id }, { $set: { status: "idle", chatId: null, lastChatId: chat._id } });
    return { status: "ended", online, endedBy: chat.endedBy === me._id ? "you" : "them" };
  }
  const rows = (await DatingMessage.find({ chatId: chat._id, ...(after && isValidObjectId(after) ? { _id: { $gt: new Types.ObjectId(after) } } : {}) })
    .sort({ _id: 1 })
    .limit(200)
    .lean()) as unknown as IDatingMessage[];
  return {
    status: "chatting",
    online,
    // Only the country is shown, as a flag (the start screen says so); nothing finer is ever looked up.
    partner: { country: partner.country, gender: partner.gender },
    messages: rows.map((m) => ({ id: String(m._id), text: m.text, mine: m.from === me._id })),
  };
}

async function state(id: string, after: string | null = null): Promise<State> {
  const online = await onlineCount();
  let me = (await DatingSession.findById(id).lean()) as Session | null;
  if (!me) return { status: "idle", online };
  if (me.status === "waiting" || (me.status === "matching" && (!me.matchingAt || me.matchingAt < ago(STUCK_MS)))) {
    await tryMatch(me);
    me = (await DatingSession.findById(id).lean()) as Session | null;
    if (!me) return { status: "idle", online };
  }
  if (me.status === "chatting") return chatState(me, after, online);
  return { status: me.status === "idle" ? "idle" : "waiting", online };
}

export async function GET(req: NextRequest) {
  await connection();
  await connectDB();
  const me = await currentSession();
  if (!me) return json({ status: "idle", online: await onlineCount() } satisfies State);
  await DatingSession.updateOne({ _id: me._id }, { $set: { lastSeen: new Date() } });
  return json(await state(me._id, req.nextUrl.searchParams.get("after")));
}

export async function POST(req: NextRequest) {
  await connection();
  await connectDB();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action = body?.action;
  const now = new Date();
  let me = await currentSession();

  if (action === "start") {
    // "Next" sends no choices: it reuses the ones made on the start screen.
    const gender = body?.gender === "male" || body?.gender === "female" ? body.gender : me?.gender;
    if (!gender) return json({ error: "Choose male or female" }, 400);
    if (body?.adult !== true && !me) return json({ error: "You must be 18 or older" }, 400);
    const ip = clientIp(req);
    const viewer = await getViewer().catch(() => null);
    const ipHash = ip ? sha(`${process.env.NEXTAUTH_SECRET ?? ""}:${ip}`) : "";

    if (ipHash) {
      const reporters = await DatingReport.distinct("reporter", { reportedIpHash: ipHash, createdAt: { $gte: ago(24 * 60 * 60 * 1000) } });
      if (reporters.length >= REPORTS_TO_BLOCK) return json({ error: "You were reported by several people. Try again tomorrow." }, 403);
    }

    if (me?.status === "chatting" && me.chatId) await endChat(me.chatId, me._id);
    if (!me) {
      if (ipHash && (await DatingSession.countDocuments({ ipHash, createdAt: { $gte: ago(60 * 60 * 1000) } })) >= SESSIONS_PER_IP_HOUR) {
        return json({ error: "Too many new chats. Try again later." }, 429);
      }
      const token = randomBytes(24).toString("base64url");
      (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 24 * 60 * 60 });
      me = { _id: sha(token), startsCount: 0 } as Session;
    }

    const freshWindow = !me.startsWindow || me.startsWindow < ago(10 * 60 * 1000);
    if (!freshWindow && me.startsCount >= STARTS_PER_WINDOW) return json({ error: "Slow down a little. Try again in a few minutes." }, 429);
    const country = await ipCountry(req);
    const { region, city } = ipPlace(req);
    await DatingSession.updateOne(
      { _id: me._id },
      {
        $set: {
          gender: gender as DatingGender,
          // A visitor who signs in (or out) between chats is stored as who they are now.
          userId: viewer?.id ?? null,
          userName: viewer?.name ?? "",
          userEmail: viewer?.email ?? "",
          country,
          region,
          city,
          ip,
          ipHash,
          status: "waiting",
          waitingSince: now,
          chatId: null,
          lastSeen: now,
          ...(freshWindow ? { startsWindow: now, startsCount: 1 } : {}),
        },
        ...(freshWindow ? {} : { $inc: { startsCount: 1 } }),
      },
      { upsert: true }
    );
    return json(await state(me._id));
  }

  if (!me) return json({ error: "Start a chat first" }, 400);

  if (action === "leave") {
    if (me.status === "chatting" && me.chatId) await endChat(me.chatId, me._id);
    await DatingSession.updateOne({ _id: me._id }, { $set: { status: "idle", chatId: null, ...(me.chatId ? { lastChatId: me.chatId } : {}) } });
    return json({ status: "idle", online: await onlineCount() } satisfies State);
  }

  if (action === "message") {
    const text = typeof body?.text === "string" ? body.text.trim().slice(0, DATING_TEXT_MAX) : "";
    if (!text) return json({ error: "Write a message" }, 400);
    if (me.status !== "chatting" || !me.chatId) return json({ error: "You're not in a chat" }, 400);
    const chat = (await DatingChat.findById(me.chatId).select("endedAt").lean()) as IDatingChat | null;
    if (!chat || chat.endedAt) return json({ error: "This chat has ended" }, 400);
    const freshWindow = !me.msgWindow || me.msgWindow < ago(10_000);
    if (!freshWindow && me.msgCount >= MSGS_PER_WINDOW) return json({ error: "You're sending messages too fast" }, 429);
    await DatingSession.updateOne(
      { _id: me._id },
      freshWindow ? { $set: { msgWindow: now, msgCount: 1, lastSeen: now } } : { $inc: { msgCount: 1 }, $set: { lastSeen: now } }
    );
    const msg = await DatingMessage.create({ chatId: me.chatId, from: me._id, text });
    return json({ id: String(msg._id) });
  }

  if (action === "report") {
    const chatId = me.chatId ?? me.lastChatId;
    const chat = chatId ? ((await DatingChat.findById(chatId).lean()) as IDatingChat | null) : null;
    const reported = chat ? (chat.a === me._id ? chat.b : chat.a) : me.lastPartner;
    if (!reported) return json({ error: "There's no one to report" }, 400);
    const already = await DatingReport.exists({ reporter: me._id, reported });
    if (!already) {
      const target = (await DatingSession.findById(reported).select("ipHash").lean()) as Session | null;
      const rows = chat
        ? ((await DatingMessage.find({ chatId: chat._id }).sort({ _id: -1 }).limit(30).lean()) as unknown as IDatingMessage[])
        : [];
      await DatingReport.create({
        chatId: chat?._id ?? null,
        reporter: me._id,
        reported,
        reportedIpHash: target?.ipHash ?? "",
        reason: typeof body?.reason === "string" ? body.reason.slice(0, 300) : "",
        messages: rows.reverse().map((m) => ({ fromReported: m.from === reported, text: m.text })),
      });
    }
    if (me.status === "chatting" && me.chatId) await endChat(me.chatId, me._id);
    await DatingSession.updateOne(
      { _id: me._id },
      { $set: { status: "idle", chatId: null, ...(me.chatId ? { lastChatId: me.chatId } : {}), lastPartner: reported, lastPartnerAt: now } }
    );
    return json({ ok: true });
  }

  return json({ error: "Unknown action" }, 400);
}
