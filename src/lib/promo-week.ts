// The weekly promo calendar for LinkedIn: each slot has a fixed ID (MON-1, MON-2, …) shown in the admin, so a
// slot can be pointed at and changed by name. Shared by the admin page and autopilot.

export const WEEK_KINDS = ["about", "drawing", "template", "poll", "recap", "milestone", "note", "carousel", "payout"] as const;
export type WeekKind = (typeof WEEK_KINDS)[number];
export type WeekSlot = { id: string; day: number; time: string; kind: WeekKind };

// Monday first; `day` is an index into this.
export const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const WEEK_KIND_LABELS: Record<WeekKind, string> = {
  about: "About Reblet",
  drawing: "Drawing",
  note: "Notes page",
  template: "Template",
  carousel: "Carousel",
  poll: "Poll",
  recap: "Weekly recap",
  milestone: "Milestone",
  payout: "Earn on Reblet",
};

// Kinds that take a draft you added first, oldest first. With none waiting, autopilot makes drawings and templates
// itself; notes pages and carousels only go out when you've added one.
// Earn on Reblet posts also take a draft first, so hand-written ones go out before the AI writes more.
export const DRAFTED_KINDS: WeekKind[] = ["drawing", "note", "template", "carousel", "payout"];

// The default week: five posts a day, at India time (IST). The times end in :30 so they fall exactly on the hourly
// publishing run (IST is UTC+5:30).
export const WEEK_TIMEZONE = "Asia/Kolkata";
const LAST: WeekKind[] = ["drawing", "poll", "template", "drawing", "poll", "recap", "milestone"];
const PLAN: WeekKind[][] = LAST.map((last) => ["about", "drawing", "template", "about", last]);
const TIMES = ["08:30", "11:30", "13:30", "17:30", "20:30"];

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
  return `${title.trim() || "A notes template"}. Free on Reblet.

Open it and take what you need:
${link}`;
}

export function drawingPostText(title: string, link: string) {
  return `${title.trim() || "This drawing"}, on one page.

Numbered so you can follow it step by step. Full size here, zoom into any part:
${link}`;
}

// What the "what should I draw next" polls offer, four at a time, skipping ones drawn or offered recently. Autopilot
// draws them in this order, then asks the AI for new ones. Each is under 30 characters (LinkedIn's limit for a poll
// option). The first ones are already drawn; Indian apps come early.
export const DRAW_TOPICS = [
  "Netflix",
  "WhatsApp",
  "YouTube",
  "Instagram",
  "Google Maps",
  "Spotify",
  "Uber",
  "UPI payments",
  "IRCTC Tatkal booking",
  "Hotstar IPL live streaming",
  "Swiggy",
  "Zomato",
  "Zerodha",
  "Flipkart Big Billion Days",
  "Ola",
  "PhonePe",
  "Paytm",
  "Zepto 10-minute delivery",
  "Razorpay",
  "BookMyShow",
  "Dream11",
  "CRED",
  "Meesho",
  "Aadhaar authentication",
  "Myntra",
  "Blinkit",
  "Twitter / X",
  "Google Docs",
  "Google Search",
  "Gmail",
  "Amazon checkout",
  "LinkedIn feed",
  "Instagram Reels",
  "Telegram",
  "Zoom",
  "Slack",
  "Discord",
  "Reddit",
  "TikTok",
  "Dropbox",
  "Airbnb",
  "Stripe payments",
  "GitHub",
  "Notion",
  "Figma",
  "ChatGPT",
  "LeetCode",
  "URL shortener",
  "Rate limiter",
  "Notification system",
  "Web crawler",
  "Search autocomplete",
  "Distributed cache",
  "Leaderboard",
  "Ticket booking",
  "Hotel booking",
  "Food delivery",
  "Ride matching",
  "Payment gateway",
  "News feed",
  "Chat app",
  "Video calling",
  "Online code judge",
  "Google Drive",
  "Twitch live streaming",
  "Tinder",
  "Pinterest",
  "Shopify",
  "Coinbase",
  "Robinhood",
  "Snapchat stories",
  "Duolingo",
  "Canva",
  "Truecaller",
  "ShareChat",
  "JioCinema",
  "Nykaa",
  "Groww",
  "MakeMyTrip",
  "Practo",
  "Unacademy live classes",
  "Rapido",
  "Lenskart",
  "Urban Company",
  "Udemy",
  "Medium",
  "Quora",
  "Wikipedia",
  "Google Calendar",
  "Microsoft Teams",
  "Apple Pay",
  "Amazon Prime Video",
  "Swiggy Instamart",
  "Kafka",
  "Load balancer",
  "Key-value store",
  "Unique ID generator",
  "Logging system",
  "Metrics and alerting",
  "Feature flags",
  "CI/CD pipeline",
];

// A poll of four topics nobody has drawn or been offered lately, or null when fewer than four are left.
export function nextPoll(skip: string[]) {
  const fresh = DRAW_TOPICS.filter((t) => !skip.includes(t));
  if (fresh.length < 4) return null;
  return {
    question: "Which system design should I draw next?",
    options: fresh.slice(0, 4),
    content: "Drawing one of these next. Vote and I'll post it here.",
  };
}
