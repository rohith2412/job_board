import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { draftDailyPlan, type SlotType } from "@/lib/linkedin-spotlight";
import { layoutDesign } from "@/lib/design-drawing";
import { aiDesignSpec, createDesignPage, drawnTopics, nextDesignTopic } from "@/lib/design-pages";
import { designImage } from "@/lib/design-image";
import { milestoneImage, userGrowth } from "@/lib/milestone-image";
import { noteImage, recapImage, weeklyRecap } from "@/lib/promo";
import { aboutPostText, nextAboutPost } from "@/lib/promo-about";
import { aiPayoutPost } from "@/lib/promo-payout";
import { aboutImage } from "@/lib/about-image";
import { makeTemplatePage } from "@/lib/template-pages";
import { DRAFTED_KINDS, SITE, WEEK_TIMEZONE, drawingPostText, milestonePostText, nextPoll, recapPostText, templatePostText, type WeekSlot } from "@/lib/promo-week";
import { uploadToR2 } from "@/lib/r2";
import { LinkedInPost, PROMO_KINDS } from "@/models/LinkedInPost";
import { LinkedInAccount } from "@/models/LinkedInAccount";

// Keeps the LinkedIn queue filled. Every run, empty slots in the next two days get a scheduled post, so there's
// time to edit or delete it first. Two plans can be set: `week`, a calendar of slots per weekday with fixed IDs
// (MON-1, …), each naming the kind of post that goes there; and the older `slots`, the same times every day.

// "promo" slots post the oldest promo draft (a drawing, a notes page, a milestone); the rest draft job posts.
export type AutopilotSlot = { time: string; type: SlotType | "promo" };
export type AutopilotSettings = { enabled: boolean; slots: AutopilotSlot[]; week: WeekSlot[]; timezone: string; updatedAt?: Date };

const SETTINGS_ID = "linkedin-autopilot";
const LOOKAHEAD_MS = 48 * 60 * 60 * 1000;
// Recaps and milestones are made a few hours ahead, so their numbers are close to current when they go out.
const FRESH_LOOKAHEAD_MS = 3 * 60 * 60 * 1000;
const MIN_LEAD_MS = 30 * 60 * 1000;
const SLOT_MATCH_MS = 30 * 60 * 1000;
const LOCK_GAP_MS = 5 * 60 * 1000;
// A cron run has 300 s. New AI work (a drawing, a template, an AI-written post) only starts in the first 120 s, and
// retries stop at 210 s; slots left over are filled on the next hourly run.
const AI_START_MS = 120_000;
const AI_RETRY_MS = 210_000;

export const DEFAULT_SETTINGS: AutopilotSettings = { enabled: false, timezone: WEEK_TIMEZONE, slots: [], week: [] };

function settingsCollection() {
  return mongoose.connection.collection<AutopilotSettings & { _id: string }>("settings");
}

export async function getAutopilot(): Promise<AutopilotSettings> {
  await connectDB();
  const doc = await settingsCollection().findOne({ _id: SETTINGS_ID });
  if (!doc) return DEFAULT_SETTINGS;
  return { enabled: doc.enabled, slots: doc.slots ?? [], week: doc.week ?? [], timezone: doc.timezone, updatedAt: doc.updatedAt };
}

export async function saveAutopilot(settings: Omit<AutopilotSettings, "updatedAt">) {
  await connectDB();
  await settingsCollection().updateOne(
    { _id: SETTINGS_ID },
    { $set: { ...settings, updatedAt: new Date() } },
    { upsert: true }
  );
}

// Minutes the zone is ahead of UTC at a given instant (e.g. -300 for Toronto in winter).
function zoneOffsetMinutes(at: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(at)
      .map((p) => [p.type, p.value])
  );
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
  return Math.round((asUtc - at.getTime()) / 60000);
}

// The instant when a zone's wall clock reads `time` on the given zone-local date.
function zonedInstant(year: number, month: number, day: number, time: string, timeZone: string) {
  const [h, m] = time.split(":").map(Number);
  const guess = Date.UTC(year, month, day, h, m);
  const first = guess - zoneOffsetMinutes(new Date(guess), timeZone) * 60000;
  return new Date(guess - zoneOffsetMinutes(new Date(first), timeZone) * 60000);
}

type Upcoming = { when: Date; type: AutopilotSlot["type"] } | { when: Date; slot: WeekSlot };

const WEEKDAY: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function upcomingSlotTimes(settings: AutopilotSettings, now: Date) {
  const out: Upcoming[] = [];
  const inWindow = (when: Date, lookahead: number) => {
    const lead = when.getTime() - now.getTime();
    return lead >= MIN_LEAD_MS && lead <= lookahead;
  };
  for (let d = -1; d <= 3; d++) {
    const day = new Date(now.getTime() + d * 86_400_000);
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone: settings.timezone, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" })
        .formatToParts(day)
        .map((p) => [p.type, p.value])
    );
    const at = (time: string) => zonedInstant(Number(parts.year), Number(parts.month) - 1, Number(parts.day), time, settings.timezone);
    for (const slot of settings.slots) {
      if (!/^\d{2}:\d{2}$/.test(slot.time)) continue;
      const when = at(slot.time);
      if (inWindow(when, LOOKAHEAD_MS)) out.push({ when, type: slot.type });
    }
    for (const slot of settings.week) {
      if (slot.day !== WEEKDAY[parts.weekday] || !/^\d{2}:\d{2}$/.test(slot.time)) continue;
      const when = at(slot.time);
      if (inWindow(when, slot.kind === "recap" || slot.kind === "milestone" ? FRESH_LOOKAHEAD_MS : LOOKAHEAD_MS)) out.push({ when, slot });
    }
  }
  return out.sort((a, b) => a.when.getTime() - b.when.getTime());
}

// Runs at most once per few minutes across all instances, so overlapping cron calls can't double-fill a slot.
async function takeLock(now: Date) {
  const locks = mongoose.connection.collection<{ _id: string; lastRunAt: Date }>("schedulerlocks");
  try {
    await locks.findOneAndUpdate(
      { _id: SETTINGS_ID, lastRunAt: { $lt: new Date(now.getTime() - LOCK_GAP_MS) } },
      { $set: { lastRunAt: now } },
      { upsert: true }
    );
    return true;
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return false;
    throw err;
  }
}

export async function runAutopilot({ force = false } = {}) {
  const settings = await getAutopilot();
  if (!settings.enabled || (settings.slots.length === 0 && settings.week.length === 0)) return { enabled: false, scheduled: 0 };
  const now = new Date();
  const budget = { aiUntil: now.getTime() + AI_START_MS, retryUntil: now.getTime() + AI_RETRY_MS };
  if (!force && !(await takeLock(now))) return { enabled: true, scheduled: 0, skipped: "recently ran" };

  const slots = upcomingSlotTimes(settings, now);
  if (!slots.length) return { enabled: true, scheduled: 0 };
  const taken = (await LinkedInPost.find({
    status: { $in: ["scheduled", "publishing", "posted"] },
    scheduledFor: { $gte: new Date(slots[0].when.getTime() - SLOT_MATCH_MS), $lte: new Date(slots.at(-1)!.when.getTime() + SLOT_MATCH_MS) },
  })
    .select("scheduledFor")
    .lean()) as unknown as { scheduledFor: Date }[];
  const open = slots.filter((s) => !taken.some((t) => Math.abs(new Date(t.scheduledFor).getTime() - s.when.getTime()) < SLOT_MATCH_MS));
  if (!open.length) return { enabled: true, scheduled: 0 };

  const week = await fillWeekSlots(open.flatMap((s) => ("slot" in s ? [s] : [])), budget);
  const daily = open.flatMap((s) => ("type" in s ? [s] : []));
  const promoted = await schedulePromoDrafts(daily.filter((s) => s.type === "promo").map((s) => s.when));
  const jobSlots = daily.flatMap((s) => (s.type === "promo" ? [] : [{ when: s.when.toISOString(), type: s.type }]));
  const drafts = jobSlots.length ? await draftDailyPlan(jobSlots) : [];
  if (drafts.length) {
    await LinkedInPost.insertMany(
      drafts.map((d) => ({
        content: d.content,
        profile: "personal1",
        status: "scheduled",
        jobSlugs: d.jobSlugs,
        kind: d.kind,
        ...(d.ref ? { ref: d.ref } : {}),
        scheduledFor: new Date(d.when),
      }))
    );
  }
  return { enabled: true, scheduled: drafts.length + promoted + week.filled.length, open: open.length, week };
}

// The connected LinkedIn profiles that haven't expired, to spread autopilot's posts across them.
async function liveProfiles(): Promise<string[]> {
  // Only the two personal profiles: an old "company" connection may still be stored, and posts can't name it.
  const accounts = (await LinkedInAccount.find({ expiresAt: { $gt: new Date() }, profileKey: { $in: ["personal1", "personal2"] } })
    .select("profileKey")
    .lean()) as unknown as { profileKey: string }[];
  const keys = [...new Set(accounts.map((a) => a.profileKey))];
  return keys.length ? keys : ["personal1"];
}

// A random profile, so each post goes out from one account and the accounts take turns unpredictably.
const randomProfile = (keys: string[]) => keys[Math.floor(Math.random() * keys.length)];

type Base = { profile: string; status: string; jobSlugs: string[]; kind: string; slotId: string; scheduledFor: Date };
type Budget = { aiUntil: number; retryUntil: number };

async function upload(kind: string, image: Response) {
  return uploadToR2(`linkedin/auto/${kind}-${randomUUID()}.png`, Buffer.from(await image.arrayBuffer()), "image/png");
}

// Draws the next system design nobody has drawn yet (AI writes the design, the layout code draws it), saves it as a
// shared drawing page, and schedules a post with its picture.
async function autoDrawing(base: Base, budget: Budget) {
  const topic = await nextDesignTopic();
  if (!topic) return false;
  const spec = await aiDesignSpec(topic, budget.retryUntil);
  if (!spec) throw new Error(`AI couldn't design ${topic}`);
  const page = await createDesignPage(spec);
  const image = await upload("drawing", await designImage(layoutDesign(spec)));
  await LinkedInPost.create({
    ...base,
    kind: "drawing",
    ref: page.id,
    content: drawingPostText(spec.title, `${SITE}/n/${page.shareId}`),
    image,
    imageAlt: `Hand-drawn diagram: ${spec.title}`,
  });
  return true;
}

// Makes the next free notes template as a shared page and schedules a post with a picture of it.
async function autoTemplate(base: Base, budget: Budget) {
  const page = await makeTemplatePage(budget.retryUntil);
  if (!page) return false;
  const image = await upload("template", await noteImage({ title: page.title, icon: page.icon, content: page.content, updatedAt: page.updatedAt }));
  await LinkedInPost.create({
    ...base,
    kind: "template",
    ref: page.id,
    content: templatePostText(page.title, `${SITE}/n/${page.shareId}`),
    image,
    imageAlt: `Notes template: ${page.title}`,
  });
  return true;
}

// A short post about Reblet with its headline card.
async function autoAbout(base: Base, budget: Budget) {
  const post = await nextAboutPost({ allowAI: Date.now() < budget.aiUntil });
  if (!post) return false;
  const image = await upload("about", await aboutImage(post));
  await LinkedInPost.create({ ...base, kind: "about", ref: post.ref, content: aboutPostText(post), image, imageAlt: post.headline });
  return true;
}

// An Earn on Reblet post written by the AI (hand-written drafts are taken before this is reached).
async function autoPayout(base: Base) {
  const content = await aiPayoutPost();
  if (!content) return false;
  await LinkedInPost.create({ ...base, kind: "payout", ref: "payout-ai", content });
  return true;
}

// Fills calendar slots. Drawings, templates, notes pages and carousels take the oldest draft of their kind first;
// with none waiting, autopilot draws a drawing or makes a template itself. Posts about Reblet, polls, recaps and
// milestones are always made here. When making one fails (or a poll has no topics left), an "about Reblet" post
// goes there instead, so slots don't go empty. AI work that doesn't fit in this run is left for the next (`later`).
async function fillWeekSlots(open: { when: Date; slot: WeekSlot }[], budget: Budget) {
  const profiles = await liveProfiles();
  const filled: string[] = [];
  const empty: string[] = [];
  const later: string[] = [];
  const failed: { slot: string; error: string }[] = [];
  for (const { when, slot } of open) {
    const base: Base = { profile: randomProfile(profiles), status: "scheduled", jobSlugs: [], kind: slot.kind, slotId: slot.id, scheduledFor: when };
    const aiKind = slot.kind === "drawing" || slot.kind === "template" || slot.kind === "payout";
    try {
      let made = false;
      if (DRAFTED_KINDS.includes(slot.kind)) {
        // Only a post that's still a draft is taken, so one edited or scheduled meanwhile is left alone.
        made = Boolean(
          await LinkedInPost.findOneAndUpdate(
            { status: "draft", kind: slot.kind },
            { $set: { status: "scheduled", scheduledFor: when, slotId: slot.id, profile: base.profile } },
            { sort: { createdAt: 1 } }
          )
        );
      }
      if (!made && aiKind && Date.now() > budget.aiUntil) {
        later.push(slot.id);
        continue;
      }
      if (!made) {
        if (slot.kind === "drawing") made = await autoDrawing(base, budget).catch((err) => (failed.push({ slot: slot.id, error: String(err?.message ?? err) }), false));
        else if (slot.kind === "template") made = await autoTemplate(base, budget).catch((err) => (failed.push({ slot: slot.id, error: String(err?.message ?? err) }), false));
        else if (slot.kind === "poll") {
          const recent = (await LinkedInPost.find({ kind: "poll" }).sort({ createdAt: -1 }).limit(3).select("poll").lean()) as unknown as {
            poll?: { options: string[] };
          }[];
          // Only topics not drawn yet, and not offered in the last few polls.
          const p = nextPoll([...recent.flatMap((r) => r.poll?.options ?? []), ...(await drawnTopics())]);
          if (p) {
            await LinkedInPost.create({ ...base, content: p.content, poll: { question: p.question, options: p.options } });
            made = true;
          }
        } else if (slot.kind === "recap" || slot.kind === "milestone") {
          const post =
            slot.kind === "recap"
              ? await weeklyRecap().then(async (r) => ({ content: recapPostText(r), image: await recapImage(r), alt: "This week on Reblet, in four numbers" }))
              : await userGrowth().then(async (c) => ({ content: milestonePostText(c), image: await milestoneImage(c), alt: `${c.total.toLocaleString("en-US")} people on Reblet` }));
          await LinkedInPost.create({ ...base, content: post.content, image: await upload(slot.kind, post.image), imageAlt: post.alt });
          made = true;
        } else if (slot.kind === "about") made = await autoAbout(base, budget);
        else if (slot.kind === "payout") made = await autoPayout(base).catch((err) => (failed.push({ slot: slot.id, error: String(err?.message ?? err) }), false));
      }
      // Couldn't make what the slot asks for: a post about Reblet instead (notes pages and carousels stay empty,
      // they're only ever added by hand).
      if (!made && slot.kind !== "note" && slot.kind !== "carousel" && slot.kind !== "about") made = await autoAbout(base, budget);
      (made ? filled : empty).push(slot.id);
    } catch (err) {
      failed.push({ slot: slot.id, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return { filled, empty, later, failed };
}

// Fills promo slots from promo drafts, oldest first, not posting the same kind twice in a row when another is
// waiting. A slot with no draft left stays empty.
async function schedulePromoDrafts(slots: Date[]) {
  if (!slots.length) return 0;
  const backlog = (await LinkedInPost.find({ status: "draft", kind: { $in: PROMO_KINDS } })
    .sort({ createdAt: 1 })
    .select("_id kind")
    .lean()) as unknown as { _id: string; kind: string }[];
  const last = (await LinkedInPost.findOne({ kind: { $in: PROMO_KINDS }, status: { $in: ["scheduled", "publishing", "posted"] } })
    .sort({ scheduledFor: -1 })
    .select("kind")
    .lean()) as unknown as { kind: string } | null;
  let lastKind = last?.kind;
  let count = 0;
  for (const when of slots) {
    if (!backlog.length) break;
    const i = Math.max(0, backlog.findIndex((p) => p.kind !== lastKind));
    const [pick] = backlog.splice(i, 1);
    // Only a post that's still a draft is taken, so one edited or scheduled meanwhile is left alone.
    const res = await LinkedInPost.updateOne({ _id: pick._id, status: "draft" }, { $set: { status: "scheduled", scheduledFor: when } });
    if (res.modifiedCount) {
      lastKind = pick.kind;
      count++;
    }
  }
  return count;
}
