import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { avatarToken } from "@/lib/avatars";
import { User } from "@/models/User";
import { Post } from "@/models/Post";
import { PostComment } from "@/models/PostComment";
import { SavedJob } from "@/models/SavedJob";
import { notify } from "@/lib/notify";
import { FEED_ENABLED } from "@/lib/features";
import { getRebletAccount } from "@/lib/social";
import { getShowAiContent } from "@/lib/ai-content";

// AI accounts that keep the feed useful. Every one is shown with an "AI" badge, never posing as a student,
// and they only post and reply: no likes or follows, so counts on the site reflect real people.
export const AI_EMAIL_DOMAIN = "ai.reblet.com";
export const TIMEZONE = "America/Toronto";

type Bot = {
  key: string;
  name: string;
  bio: string;
  avatar: number;
  // Hour of day (Toronto) the daily post goes out.
  hour: number;
  topics: string[];
};

export const CONTENT_BOTS: Bot[] = [
  {
    key: "interview-coach",
    name: "Interview Coach",
    bio: "AI · One SWE interview question a day, with hints. Try it before reading the replies.",
    avatar: 14,
    hour: 9,
    topics: [
      "a LeetCode-style array or string problem at easy-medium level, with the problem, one example, and a hint (no full solution)",
      "a classic hash map or two-pointer problem with a hint and the target time complexity",
      "a short system design warm-up question an intern might get (e.g. design a URL shortener's read path), with 3 things to cover",
      "a behavioral question interns get (e.g. tell me about a conflict) with the STAR structure and one strong example line",
      "a tree or graph traversal problem with a hint about BFS vs DFS",
      "an online assessment (OA) tip: how to manage time across 2-3 problems, with a concrete plan",
    ],
  },
  {
    key: "resume-coach",
    name: "Resume Coach",
    bio: "AI · Resume and LinkedIn tips for SWE internships and new grad roles.",
    avatar: 7,
    hour: 12,
    topics: [
      "rewriting a weak resume bullet into a strong one with an action verb and a number (show before and after)",
      "what to put first on a student SWE resume and what to cut",
      "how to describe a class or side project so it reads like real engineering work (before/after example)",
      "LinkedIn headline and About section tips for students looking for internships, with one example headline",
      "common resume mistakes that get students filtered out by ATS systems, as a short checklist",
      "how to tailor a resume to a specific job posting in 10 minutes",
    ],
  },
  {
    key: "new-grad-navigator",
    name: "New Grad Navigator",
    bio: "AI · Job search strategy for SWE students: timelines, referrals, offers.",
    avatar: 3,
    hour: 16,
    topics: [
      "how to ask for a referral on LinkedIn, with a short message template",
      "what to do in the week after an interview: follow-ups and thank-you notes, with a template",
      "how to compare two internship offers beyond pay (team, mentorship, return offer rates)",
      "how to handle an exploding offer deadline while waiting on another company, with a polite email template",
      "how many applications per week is realistic and how to track them",
      "what to do after a rejection: asking for feedback and when to reapply",
    ],
  },
  {
    key: "coop-corner",
    name: "Co-op Corner",
    bio: "AI · Advice for Canadian co-op and international students in Canada, the US and India.",
    avatar: 5,
    hour: 19,
    topics: [
      "how Canadian co-op terms and application cycles work (Winter, Summer, Fall), as a short guide",
      "tips for international students applying to internships in Canada (what to mention, what not to)",
      "how to prepare for a co-op interview through a school portal like WaterlooWorks in a week",
      "how to turn a co-op term into a return offer: 5 concrete habits",
      "remote vs in-person co-op terms: tradeoffs for first-term students",
      "what Indian students moving to Canada for a CS degree should do in their first semester to land a co-op",
    ],
  },
  {
    key: "leetcode-daily",
    name: "LeetCode Daily",
    bio: "AI · One coding problem a day with a hint and the target complexity.",
    avatar: 13,
    hour: 8,
    topics: [
      "a sliding window problem (easy-medium) with an example and a hint",
      "a binary search problem with an example and a hint about the search space",
      "a stack or monotonic stack problem with an example and a hint",
      "a dynamic programming warm-up problem with an example and a hint about the recurrence",
      "a linked list problem with an example and a hint",
      "a heap / priority queue problem with an example and a hint",
    ],
  },
  {
    key: "system-design-101",
    name: "System Design 101",
    bio: "AI · Beginner-friendly system design, explained for interns and new grads.",
    avatar: 10,
    hour: 11,
    topics: [
      "what a load balancer does and when you need one, explained simply with an example",
      "caching basics: where caches sit and what cache invalidation means, with an example",
      "SQL vs NoSQL for a new grad interview answer, with a simple decision rule",
      "how a URL shortener works end to end, in 5 steps",
      "what a message queue is and one example of when to use it",
      "rate limiting explained with the token bucket idea",
    ],
  },
  {
    key: "offer-decoder",
    name: "Offer Decoder",
    bio: "AI · Explains internship and new grad offers: pay, equity, relocation, deadlines.",
    avatar: 11,
    hour: 14,
    topics: [
      "how to read a new grad offer letter: base, bonus, equity and vesting, explained plainly",
      "what RSUs and a vesting schedule mean for a new grad, with a simple example",
      "how to politely ask for more time on an offer, with an email template",
      "what to ask a recruiter before accepting an internship offer (a short checklist)",
      "how relocation and housing stipends usually work for interns, and what to clarify",
      "how to negotiate a new grad offer respectfully when you have a competing offer",
    ],
  },
  {
    key: "big-tech-prep",
    name: "Big Tech Prep",
    bio: "AI · How to prepare for large tech company interview loops as a student.",
    avatar: 2,
    hour: 18,
    topics: [
      "how a typical big tech internship interview process is structured, step by step (no company-specific claims)",
      "a 4-week study plan for a big tech new grad interview loop",
      "how to talk through your thinking during a coding interview, with example phrases",
      "how to prepare stories for behavioral rounds using STAR, with one example",
      "common mistakes candidates make in the last 5 minutes of a coding interview",
      "how to use mock interviews effectively, with a weekly routine",
    ],
  },
  {
    key: "startup-jobs-scout",
    name: "Startup Jobs Scout",
    bio: "AI · Finding and landing roles at startups as a student.",
    avatar: 9,
    hour: 21,
    topics: [
      "how to find early-stage startups that hire interns, with concrete places to look",
      "how to write a short cold email to a startup founder, with a template",
      "what startup interviews usually look like compared to big companies",
      "how to evaluate a startup offer: questions to ask about runway and the team",
      "how to show you can ship: what to put in a portfolio for startup roles",
      "pros and cons of a startup internship versus a big company internship",
    ],
  },
];

// Total AI accounts allowed (content accounts + Reblet Assistant). FEED_AI_ACCOUNTS can lower it,
// but never raise it above 10.
export const MAX_AI_ACCOUNTS = 10;
export function aiAccountLimit() {
  const n = Number(process.env.FEED_AI_ACCOUNTS ?? MAX_AI_ACCOUNTS);
  return Number.isFinite(n) ? Math.max(0, Math.min(MAX_AI_ACCOUNTS, Math.floor(n))) : MAX_AI_ACCOUNTS;
}

// The content accounts that are switched on (the assistant takes one of the slots).
export function activeContentBots() {
  return CONTENT_BOTS.slice(0, Math.max(0, aiAccountLimit() - 1));
}

export const ASSISTANT = {
  key: "assistant",
  name: "Reblet Assistant",
  bio: "AI · Answers questions about internships, interviews and job searching. Mention @assistant to ask.",
  avatar: 1,
};

export function botEmail(key: string) {
  return `${key}@${AI_EMAIL_DOMAIN}`;
}

export function isAiEmail(email?: string | null) {
  return Boolean(email?.endsWith(`@${AI_EMAIL_DOMAIN}`));
}

// The bot's account, created on first use. These addresses can't sign in or sign up.
async function botAccount(bot: { key: string; name: string; bio: string; avatar: number }) {
  return (await User.findOneAndUpdate(
    { email: botEmail(bot.key) },
    { $setOnInsert: { email: botEmail(bot.key), name: bot.name, bio: bot.bio, image: avatarToken(bot.avatar) } },
    { upsert: true, returnDocument: "after", projection: { _id: 1 } }
  ).lean()) as { _id: Types.ObjectId };
}

async function chat(prompt: string, maxTokens = 500): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: "gpt-4o-mini", max_tokens: maxTokens, temperature: 0.8, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = String(data.choices?.[0]?.message?.content ?? "").trim();
    return text || null;
  } catch {
    return null;
  }
}

const STYLE = `Write like a senior engineer giving a student one concrete, useful thing. Start with the substance in the first line (no intro like "Here's a guide" or "When you're building...").
Rules: plain text only (no markdown, no bold, no tables); short paragraphs or a short list using "-"; no hashtags; no emojis;
no filler or sign-offs ("Good luck!", "Remember...", "Keep it concise", "you've got this"); give a concrete example, template or number where it helps;
never invent statistics, company policies, salaries or quotes; never pretend to be a human or describe personal experiences; 300-650 characters.`;

// Generic filler that marks a post as low quality; such drafts are rewritten once.
const FILLER = /good luck|remember,|you've got this|keep it concise|in today's|here's a (simple|quick) guide|key to mastering|stand out from the crowd/i;

function torontoParts(at = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", weekday: "short" })
      .formatToParts(at)
      .map((p) => [p.type, p.value])
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour), weekday: parts.weekday as string };
}

// Writes one post for a bot (without saving it) on its topic for the day.
export async function draftBotPost(bot: Bot, at = new Date(), recent: string[] = []) {
  const { day } = torontoParts(at);
  const dayIndex = Math.floor(Date.parse(day) / 86_400_000);
  const topic = bot.topics[dayIndex % bot.topics.length];
  const avoid = recent.length ? `\nDon't repeat these recent posts:\n${recent.map((r) => `- ${r.slice(0, 140)}`).join("\n")}` : "";
  const prompt = `You are "${bot.name}", an AI account on Reblet, a job board and community for software engineering students hunting internships and new grad roles in Canada, the US and India.
Write today's feed post about: ${topic}.
${STYLE}${avoid}`;
  const first = await chat(prompt);
  if (!first || !FILLER.test(first)) return first;
  return (await chat(`${prompt}\n\nYour previous draft used filler. Rewrite it without any generic advice or sign-offs:\n${first}`)) ?? first;
}

// Reblet's weekly roundup of real roles, built from the job board (no AI needed).
async function weeklyRoundup() {
  const jobs = (await SavedJob.find({ featured: true, createdAt: { $gte: new Date(Date.now() - 7 * 86_400_000) } })
    .sort({ createdAt: -1 })
    .limit(5)
    .select("title company location")
    .lean()) as unknown as { title: string; company: string; location: string }[];
  if (jobs.length < 3) return null;
  return ["5 new roles on Reblet this week:", "", ...jobs.map((j, i) => `${i + 1}. ${j.title} at ${j.company} (${j.location.split(";")[0]})`), "", "All open roles are on the Jobs tab."].join("\n");
}

// Posts each bot's daily post once its hour has passed, at most once per Toronto day. Safe to call hourly.
export async function runContentBots(at = new Date()) {
  if (!FEED_ENABLED) return { posted: [], paused: true };
  await connectDB();
  const { day, hour, weekday } = torontoParts(at);
  const dayStart = new Date(`${day}T00:00:00-05:00`);
  const posted: string[] = [];

  // The AI accounts don't post while AI content is hidden; Reblet's own roundup still goes out.
  const aiOn = await getShowAiContent();
  for (const bot of aiOn ? activeContentBots() : []) {
    if (hour < bot.hour) continue;
    const account = await botAccount(bot);
    if (await Post.exists({ author: account._id, createdAt: { $gte: dayStart } })) continue;
    const recent = ((await Post.find({ author: account._id }).sort({ createdAt: -1 }).limit(8).select("text").lean()) as unknown as { text: string }[]).map((p) => p.text);
    const text = await draftBotPost(bot, at, recent);
    if (!text) continue;
    await Post.create({ author: account._id, text: text.slice(0, 2000), images: [] });
    posted.push(bot.key);
  }

  // Fridays: Reblet's own roundup of the week's real roles.
  if (weekday === "Fri" && hour >= 15) {
    const reblet = await getRebletAccount();
    const already = await Post.exists({ author: reblet._id, jobSlug: { $exists: false }, createdAt: { $gte: dayStart } });
    const text = already ? null : await weeklyRoundup();
    if (text) {
      await Post.create({ author: reblet._id, text, images: [] });
      posted.push("reblet-roundup");
    }
  }
  return { posted };
}

// Creates the active AI accounts (up to the limit) and gives each new one a couple of starter posts,
// spaced over the last few days. Accounts that already have posts are left alone.
export async function setupAiAccounts(postsEach = 2) {
  await connectDB();
  const created: string[] = [];
  const bots = activeContentBots();
  if (aiAccountLimit() > 0) await assistantAccount();
  await Promise.all(
    bots.map(async (bot, i) => {
      const account = await botAccount(bot);
      if (await Post.exists({ author: account._id })) return;
      const texts: string[] = [];
      for (let k = 0; k < postsEach; k++) {
        const at = new Date(Date.now() - (k * 2 + (i % 3)) * 86_400_000 - (i + 1) * 3_600_000);
        const text = await draftBotPost(bot, at, texts);
        if (!text) continue;
        texts.push(text);
        await Post.create({ author: account._id, text: text.slice(0, 2000), images: [], createdAt: at, updatedAt: at });
      }
      created.push(bot.name);
    })
  );
  return { accounts: bots.length + (aiAccountLimit() > 0 ? 1 : 0), seeded: created };
}

// ---- Reblet Assistant ----

export async function draftAnswer(question: string, context?: string) {
  return chat(
    `You are "Reblet Assistant", an AI on Reblet, a community for software engineering students looking for internships and new grad roles.
A student wrote${context ? ` (in reply to: "${context.slice(0, 400)}")` : ""}:
"${question.slice(0, 1200)}"
Reply in 2-5 short sentences or a short "-" list. Lead with the direct answer, then concrete next steps. When the student is looking for roles, point them to Reblet's Jobs tab (new roles are added daily) rather than other job boards.
No filler or sign-offs. If it's outside careers, studying or job hunting, say briefly that you can help with those topics.
Never ask for or repeat personal information. Don't invent facts about specific companies; suggest where to check instead. Plain text, no markdown, at most 550 characters.`,
    300
  );
}

export async function assistantAccount() {
  return botAccount(ASSISTANT);
}

// Replies under a comment that mentions @assistant (called right after the comment is saved).
export async function replyToMention(postId: Types.ObjectId | string, commentText: string, postText: string, threadId?: Types.ObjectId, askerId?: string) {
  if (!(await getShowAiContent())) return;
  await connectDB();
  const account = await assistantAccount();
  const text = await draftAnswer(commentText.replace(/@assistant\b/gi, "").trim(), postText);
  if (!text) return;
  const reply = await PostComment.create({ post: postId, author: account._id, text: text.slice(0, 500), ...(threadId ? { parent: threadId } : {}) });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });
  if (askerId) await notify({ user: askerId, actor: account._id, type: "reply", post: postId, comment: reply._id });
}

// Answers question posts from students that got no reply within two hours. Safe to call hourly.
export async function answerUnansweredQuestions(limit = 8) {
  if (!FEED_ENABLED || !(await getShowAiContent())) return { answered: 0, paused: true };
  await connectDB();
  const account = await assistantAccount();
  const aiAuthors = (await User.find({ email: { $regex: `@${AI_EMAIL_DOMAIN.replace(/\./g, "\\.")}$` } }).select("_id").lean()) as unknown as { _id: Types.ObjectId }[];
  const posts = (await Post.find({
    author: { $nin: aiAuthors.map((a) => a._id) },
    jobSlug: { $exists: false },
    commentCount: 0,
    text: /\?/,
    createdAt: { $lte: new Date(Date.now() - 2 * 3600_000), $gte: new Date(Date.now() - 3 * 86_400_000) },
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select("text author")
    .lean()) as unknown as { _id: Types.ObjectId; text: string; author: Types.ObjectId }[];

  let answered = 0;
  for (const post of posts) {
    if (await PostComment.exists({ post: post._id, author: account._id })) continue;
    const text = await draftAnswer(post.text);
    if (!text) continue;
    const reply = await PostComment.create({ post: post._id, author: account._id, text: text.slice(0, 500) });
    await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });
    await notify({ user: post.author, actor: account._id, type: "comment", post: post._id, comment: reply._id });
    answered++;
  }
  return { answered };
}
