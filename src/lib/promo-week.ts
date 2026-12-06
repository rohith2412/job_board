// The weekly promo calendar for LinkedIn: each slot has a fixed ID (MON-1, MON-2, …) shown in the admin, so a
// slot can be pointed at and changed by name. Shared by the admin page and autopilot.

export const WEEK_KINDS = ["drawing", "note", "template", "carousel", "poll", "recap", "milestone"] as const;
export type WeekKind = (typeof WEEK_KINDS)[number];
export type WeekSlot = { id: string; day: number; time: string; kind: WeekKind };

// Monday first; `day` is an index into this.
export const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const WEEK_KIND_LABELS: Record<WeekKind, string> = {
  drawing: "Drawing",
  note: "Notes page",
  template: "Template",
  carousel: "Carousel",
  poll: "Poll",
  recap: "Weekly recap",
  milestone: "Milestone",
};

// Made by hand ahead of time and kept as drafts; the rest autopilot makes itself when it fills the slot.
export const DRAFTED_KINDS: WeekKind[] = ["drawing", "note", "template", "carousel"];

const PLAN: WeekKind[][] = [
  ["drawing", "note", "template"],
  ["carousel", "drawing", "note"],
  ["drawing", "template", "poll"],
  ["note", "carousel", "drawing"],
  ["drawing", "template", "note"],
  ["carousel", "drawing", "recap"],
  ["note", "poll", "milestone"],
];
const TIMES = ["08:30", "12:30", "18:00"];

export const DEFAULT_WEEK: WeekSlot[] = PLAN.flatMap((kinds, day) => kinds.map((kind, i) => ({ id: `${DAYS[day]}-${i + 1}`, day, time: TIMES[i], kind })));

// The next free ID for a day: one more than the highest used, so existing IDs never change.
export function nextSlotId(week: WeekSlot[], day: number) {
  const used = week.filter((s) => s.day === day).map((s) => Number(s.id.split("-")[1]) || 0);
  return `${DAYS[day]}-${Math.max(0, ...used) + 1}`;
}

export const SLOT_ID = /^(MON|TUE|WED|THU|FRI|SAT|SUN)-\d{1,2}$/;

export function isWeekSlot(s: unknown): s is WeekSlot {
  const v = s as WeekSlot;
  return (
    Boolean(v) &&
    typeof v.id === "string" &&
    SLOT_ID.test(v.id) &&
    Number.isInteger(v.day) &&
    v.day >= 0 &&
    v.day <= 6 &&
    typeof v.time === "string" &&
    /^\d{2}:\d{2}$/.test(v.time) &&
    (WEEK_KINDS as readonly string[]).includes(v.kind)
  );
}

// ---- Post text, kept short and plain ----

export const SITE = "https://www.reblet.com";
const num = (n: number) => n.toLocaleString("en-US");

export function milestonePostText(c: { total: number; week: number }) {
  const week = c.week > 0 ? ` ${num(c.week)} joined this week.` : "";
  return `${num(c.total)} people on Reblet now.${week}

Thanks to everyone who signed up or sent it to a friend.

${SITE}`;
}

export type Recap = { users: number; posts: number; notes: number; jobs: number };

export function recapPostText(r: Recap) {
  const parts = [
    r.users ? `${num(r.users)} new ${r.users === 1 ? "person" : "people"}` : "",
    r.posts ? `${num(r.posts)} ${r.posts === 1 ? "post" : "posts"} in the feed` : "",
    r.notes ? `${num(r.notes)} notes ${r.notes === 1 ? "page" : "pages"}` : "",
    r.jobs ? `${num(r.jobs)} new ${r.jobs === 1 ? "job" : "jobs"}` : "",
  ].filter(Boolean);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "a quiet one";
  return `This week on Reblet: ${list}.

${SITE}`;
}

export function notePostText(title: string, link: string) {
  return `${title.trim() || "My notes page"}.

Sharing the whole page. Copy it if it helps:
${link}`;
}

export function templatePostText(title: string, link: string) {
  return `${title.trim() || "A notes template"}, free to copy.

Open it and take what you need:
${link}`;
}

export function drawingPostText(title: string, link: string) {
  return `${title.trim() || "This drawing"}, on one page.

Numbered so you can follow it step by step. Full size here, zoom into any part:
${link}`;
}

// What the "what should I draw next" polls offer, four at a time, skipping ones offered recently.
export const DRAW_TOPICS = [
  "Netflix",
  "WhatsApp",
  "YouTube",
  "Instagram",
  "Google Maps",
  "Spotify",
  "Twitter / X",
  "Dropbox",
  "Airbnb",
  "Zoom",
  "Slack",
  "TikTok",
  "Amazon checkout",
  "Stripe payments",
  "Discord",
  "Reddit",
];

export function nextPoll(recentlyOffered: string[]) {
  const fresh = DRAW_TOPICS.filter((t) => !recentlyOffered.includes(t));
  const pool = fresh.length >= 4 ? fresh : DRAW_TOPICS;
  const options = pool.slice(0, 4);
  return {
    question: "Which system design should I draw next?",
    options,
    content: "Drawing one of these next. Vote and I'll post it here.",
  };
}
