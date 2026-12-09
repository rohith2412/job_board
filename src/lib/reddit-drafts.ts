import { connectDB } from "@/lib/mongodb";
import { askJSON, parseJSON } from "@/lib/ai-json";
import { getAllPosts } from "@/lib/blog";
import { RedditDraft } from "@/models/RedditDraft";
import { RedditAccount, type IRedditAccount } from "@/models/RedditAccount";

// Reddit posts for the admin to review and send by hand. Each one is a useful, self-contained guide for a
// subreddit, with a short disclosure and one link to Reblet at the end. Nothing here posts to Reddit: the admin
// page opens Reddit's own post form with the draft filled in.

import { eligibility, mergeRequirements, type AccountStats, type RedditDraftInput } from "@/lib/reddit-links";

// Subreddits worth writing for, with what each one cares about. Every subreddit has its own rules on
// self-promotion, so the admin page links to them next to each draft.
export const SUBREDDITS: { name: string; audience: string }[] = [
  { name: "developersIndia", audience: "Indian developers and students: placements, off-campus hiring, freshers, DSA, interviews at Indian product companies" },
  { name: "csMajors", audience: "CS students, mostly US: internships, new grad recruiting, OAs, LeetCode, offers" },
  { name: "EngineeringStudents", audience: "engineering students of all branches: internships, studying, projects, career choices" },
  { name: "cscareerquestions", audience: "people starting or changing a software career: job search, interviews, offers, early career" },
  { name: "internships", audience: "students looking for internships in any field, mostly tech and engineering" },
];

// Drafts are plain text with plain punctuation only: periods, commas, apostrophes, quotes, question marks and
// "-". Reddit's post form shows formatting codes like **bold** as raw symbols when text arrives through a link,
// and colons, brackets and slashes everywhere read as AI-written. The one link in the disclosure is the exception.
// Bump TEXT_VERSION when the hand-written drafts or these rules change, so drafts already waiting get updated.
export const TEXT_VERSION = 2;

const disclosure = (path: string) =>
  `Full disclosure, I run reblet.com, a free site where students share OA questions, interview experiences and offers. There's a longer version of this with templates at reblet.com${path} if it's useful. Happy to answer questions in the comments.`;

// Turns any text into plain text with plain punctuation, for drafts the AI writes.
export function plainText(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*\|?\s*-{3,}.*$/gm, "")
    .replace(/[*`#|_~^]/g, "")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\S+/g, (word) => (word.includes(".") ? word : word.replace(/\//g, " or ")))
    .replace(/\s*\(([^()\n]*)\)/g, ", $1,")
    .replace(/[()]/g, "")
    .replace(/\s*:[ \t]*(?=\n|$)/g, ".")
    .replace(/\s*:(?=\s)/g, " -")
    .replace(/;/g, ",")
    .replace(/,\s*([.,?!])/g, "$1")
    .replace(/,[ \t]*(?=\n|$)/g, "")
    .replace(/^,\s*/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// The hand-written first drafts, added once each (in order) before the AI writes new ones.
export const SEED_DRAFTS: RedditDraftInput[] = [
  {
    subreddit: "developersIndia",
    title: "An off-campus job search routine for freshers that's actually easy to stick to",
    body: `Campus placement comes with structure. Drives get announced, everyone prepares for the same tests, someone from the placement cell keeps reminding you. Off-campus has none of that, and that's where most people struggle. It isn't harder, it's just easy to lose track.

Here's a setup that keeps it manageable.

Pick your companies once. Around 10-15 you'd really like to work at, and go through referrals for those. Then 20-30 good-fit product companies and funded startups where you apply directly and add a referral when you can. And a few safer options like the big service companies' national hiring drives.

Keep one tracker. A sheet with company, role, where you found it, date applied, who referred you, status and next step. Use the same few status words every time, like applied, OA, interview, offer, rejected and no reply, so you can sort it. Sounds boring, but it's what stops you missing an OA link that went to spam.

Ask for referrals with something specific. The exact role and job ID, one line about a project you built, your resume, and a simple "would you be comfortable referring me?" Follow up once after a week, then let it go. "Please refer me for any opening" rarely gets a reply.

Have a weekly rhythm instead of random bursts.
- Monday, check careers pages on your list and add new roles
- Tuesday, send 3-5 referral requests and apply to the good fits
- Wednesday, one timed OA practice, 2-3 problems in 90 minutes
- Thursday, core subjects like OS, DBMS, CN and OOP
- Friday, improve a project or do a mock interview
- Sunday, update the tracker and follow up on anything older than two weeks

One warning. A real company won't ask you to pay for training, registration, a laptop or a "security deposit". If an offer shows up without an interview, find the role on the company's own careers page before doing anything.

${disclosure("/blog/off-campus-placement-guide-freshers-india")}`,
  },
  {
    subreddit: "csMajors",
    title: "Most OA problems are one of about ten patterns. A 4-week plan to get comfortable with them",
    body: `OAs feel random at first, but after a while you notice most problems are a familiar pattern hidden inside a long story about trucks or servers. For intern and new grad OAs, these come up again and again.

- hashing, for counting, duplicates and grouping
- two pointers and sliding window
- prefix sums for range queries
- sorting plus a greedy choice, like intervals and scheduling
- binary search on the answer, the "smallest capacity that works" kind
- BFS and DFS on grids and graphs
- heaps for top-k and scheduling
- basic 1D and 2D DP
- careful simulation and string handling

With about 2 hours a day, four weeks is enough to get solid.

Week 1 is arrays, strings, hashing, two pointers and prefix sums. Also learn your language's standard library properly, like custom sorts, heaps and maps. It saves a lot of time under pressure.

Week 2 is sliding window, greedy, binary search on the answer and stacks. Start timing yourself, around 25 minutes for a medium.

Week 3 is graphs, so BFS, DFS, topological sort and union find, plus DP basics.

Week 4 is full mock OAs. 2-3 problems in 90 minutes in one sitting, then go through every mistake.

On the day itself.
- read all the problems first and start with the one you're surest about
- check the constraints, with around a hundred thousand elements you usually need n log n or better
- a correct slow solution beats an unfinished fast one, partial test cases still count
- test edge cases yourself, like empty input, one element, duplicates, negatives and overflow
- stuck for 20 minutes? Move on and come back

${disclosure("/blog/how-to-prepare-for-online-assessments-coding-tests")}`,
  },
  {
    subreddit: "EngineeringStudents",
    title: "For EE, ECE and CompE students looking at embedded or firmware internships, what they actually test",
    body: `Embedded roles tend to get less attention than general software ones, and EE, ECE and CompE students are often better placed for them than they think, because the hardware side is already familiar.

C gets tested more than anything. Pointers, memory layout, bit manipulation, structs, what volatile and static do, stack vs heap. After that it's how a microcontroller works, so registers, memory-mapped IO, interrupts and endianness. Then the common protocols, UART, I2C and SPI, plus CAN if you're looking at automotive. And how you debug with a datasheet and a debugger. C++, an RTOS like FreeRTOS or Zephyr, embedded Linux and being comfortable with a scope or logic analyser are all a strong plus.

Projects on real hardware stand out much more than simulations. A few that work well.
- a sensor driver over I2C or SPI written from the datasheet, without a library
- an RTOS project with a few tasks sharing data safely
- a battery-powered sensor where you measured the current draw before and after optimising it
- a motor or small robot controller with PWM, encoders and a PID loop

Name the hardware in the project title. "STM32 weather station on FreeRTOS" says a lot more than "weather project". And write down what broke and how you found it, because that's what interviewers tend to dig into.

Questions that come up a lot.
- what does volatile do, and when do you need it?
- set, clear and toggle a bit in a register
- what should you avoid doing inside an interrupt handler?
- when would you pick I2C vs SPI vs UART?
- mutex vs semaphore, and protecting data shared with an ISR
- how would you debug a board that resets at random?
- write a ring buffer in C

Big companies usually open summer internships between August and November, and Canadian co-ops, including 12-16 month ones, hire roughly a term ahead.

${disclosure("/blog/embedded-software-engineering-internships-guide")}`,
  },
];

// Phrases that make a post read as AI-written. The AI is told to avoid them, and a draft that still has one is
// sent back once to be rewritten, then dropped.
const BANNED_PHRASES = [
  "let's dive",
  "dive into",
  "game-changer",
  "in conclusion",
  "whether you're",
  "navigating",
  "landscape",
  "crucial",
  "key takeaways",
  "daunting",
  "journey",
  "embark",
  "practical steps",
  "it's important to",
  "ever-evolving",
  "here are some",
  "first step",
  "here's how",
  "make it count",
  "powerful tool",
  "stand out",
];

// Lines that point somewhere without a link, like "Check out more tips here."
const DANGLING = /^(?:check out|read more|learn more|see more|find more|more tips)\b.*\bhere\.?$/gim;

const FACTS = `Reblet (reblet.com) is a free platform for students and new grads in tech.
- Feed (/feed): students and working engineers post questions, OA questions, interview experiences, offers, rejections, resources and wins.
- Notes (/notes): free pages, to-do lists, tables, code blocks, drawings, AI writing help, share any page with a link.
- Rank (/rank): paste a portfolio, GitHub or LinkedIn link and get a score with tips.
- Jobs (/jobs): reviewed software engineering internships and new grad roles in the US and Canada, plus remote roles.`;

// Adds the next hand-written draft not added yet; once they're all in, the AI writes a new draft every hour while
// fewer than five are waiting, so they don't pile up when nobody is reviewing. Called from the hourly cron.
// manual: the admin tapped "Write one now", so the one-an-hour gap and the five-waiting limit don't apply.
export async function fillRedditDrafts({ allowAI = true, manual = false } = {}) {
  await connectDB();
  await refreshWaitingDrafts();
  const refs = new Set<string>(await RedditDraft.distinct("ref"));
  const seed = SEED_DRAFTS.findIndex((_, i) => !refs.has(`seed-${i}`));
  if (seed >= 0) {
    await RedditDraft.create({ ...SEED_DRAFTS[seed], ref: `seed-${seed}`, textVersion: TEXT_VERSION });
    return { added: `seed-${seed}` };
  }

  // Only drafts the admin can post now count toward the five; ones held back for a subreddit they can't post in
  // yet don't stop new ones.
  const { account, requirements } = await loadRedditAccount();
  const canPost = (subreddit: string) => eligibility(subreddit, account, requirements).postable;
  const waitingSubs = (await RedditDraft.find({ status: "draft" }).select("subreddit").lean()) as unknown as { subreddit: string }[];
  if (!manual) {
    if (waitingSubs.filter((d) => canPost(d.subreddit)).length >= 5) return { added: null, reason: "5 drafts already waiting" };
    const latest = (await RedditDraft.findOne({ ref: "ai" }).sort({ createdAt: -1 }).select("createdAt").lean()) as { createdAt?: Date } | null;
    if (latest?.createdAt && Date.now() - new Date(latest.createdAt).getTime() < 50 * 60 * 1000) return { added: null, reason: "one an hour" };
  }
  if (!allowAI) return { added: null, reason: "AI off" };

  // Write only for subreddits the admin can post in now.
  const open = SUBREDDITS.filter((s) => canPost(s.name));
  if (!open.length) return { added: null, reason: "no subreddit you can post in yet" };
  const draft = await writeDraft(open);
  if (!draft) return { added: null, reason: "AI gave no usable draft" };
  await RedditDraft.create({ ...draft, ref: "ai", textVersion: TEXT_VERSION });
  return { added: "ai", subreddit: draft.subreddit };
}

// Drafts waiting from before the current TEXT_VERSION: hand-written ones get the current text, the rest are
// cleaned. Drafts the admin edited are saved at the current version, so their edits are kept.
export async function refreshWaitingDrafts() {
  const old = (await RedditDraft.find({ status: "draft", $or: [{ textVersion: { $exists: false } }, { textVersion: { $lt: TEXT_VERSION } }] })
    .select("ref title body")
    .lean()) as unknown as { _id: unknown; ref: string; title: string; body: string }[];
  for (const d of old) {
    const seed = /^seed-(\d+)$/.exec(d.ref);
    const fresh = seed ? SEED_DRAFTS[Number(seed[1])] : undefined;
    const text = fresh ? { title: fresh.title, body: fresh.body } : { title: plainText(d.title), body: cleanBody(d.body) };
    await RedditDraft.updateOne({ _id: d._id }, { $set: { ...text, textVersion: TEXT_VERSION } });
  }
}

// Cleans an AI draft but leaves its disclosure (the last paragraph, with the link) as it is.
function cleanBody(body: string) {
  const at = body.search(/\n\n\*?(Full disclosure|Disclosure)/);
  if (at === -1) return plainText(body);
  const tail = body.slice(at).trim().replace(/^\*|\*$/g, "").replace(/^Disclosure: I run Reblet, a free community/, "Full disclosure, I run reblet.com, a free site");
  return `${plainText(body.slice(0, at))}\n\n${tail}`;
}

// The admin's typed-in Reddit stats and every known subreddit requirement (saved ones plus the built-in ones).
export async function loadRedditAccount() {
  await connectDB();
  const doc = (await RedditAccount.findOne({ key: "main" }).lean()) as IRedditAccount | null;
  const account: AccountStats = { commentKarma: doc?.commentKarma, accountCreatedAt: doc?.accountCreatedAt, statsUpdatedAt: doc?.statsUpdatedAt };
  const saved = (doc?.requirements ?? []).map(({ subreddit, minCommentKarma, minAccountDays, askModsFirst, noPromotion, postedOk, note }) => ({ subreddit, minCommentKarma, minAccountDays, askModsFirst, noPromotion, postedOk, note }));
  return { account, saved, requirements: mergeRequirements(saved) };
}

async function writeDraft(open: typeof SUBREDDITS): Promise<RedditDraftInput | null> {
  // Spread drafts across subreddits: pick the one used least recently.
  const recent = (await RedditDraft.find().sort({ createdAt: -1 }).limit(30).select("subreddit title").lean()) as unknown as { subreddit: string; title: string }[];
  const sub = [...open].sort((a, b) => lastUse(a.name) - lastUse(b.name))[0];
  function lastUse(name: string) {
    const i = recent.findIndex((r) => r.subreddit === name);
    return i === -1 ? -1 : recent.length - i;
  }
  const guides = getAllPosts().map((p) => `/blog/${p.slug}: ${p.title}`).join("\n");

  const posts = getAllPosts();
  const messages = [
    {
      role: "system",
      content: `You write genuinely useful Reddit text posts for r/${sub.name} (${sub.audience}).
The post must stand on its own: a practical guide, checklist, template or breakdown someone would save, written like a helpful student or engineer talking to peers, not like an article. 1,200 to 2,200 characters.
Plain text only, with plain punctuation only: periods, commas, apostrophes, double quotes, question marks and hyphens. No colons, semicolons, brackets, slashes, asterisks, backticks, # headings, tables or em dashes. Short paragraphs, and at most two simple lists with lines starting "- ".
Write naturally: vary sentence length, use contractions, no bold labels, and none of these phrases: ${BANNED_PHRASES.map((p) => `"${p}"`).join(", ")}. Start with a specific point, not a general opener about how hard something is.
Never invent personal experiences, statistics, company processes or numbers. No marketing language, no emoji, no hashtags, no clickbait.
Do not mention Reblet in the body; a disclosure line with one link is added after it automatically.
Pick the most relevant guide for the link from this list (give its path):
${guides}
Facts about Reblet, for context only:
${FACTS}
Avoid repeating these recent titles:
${recent.map((r) => `- ${r.title}`).join("\n") || "- (none)"}
Reply as JSON: {"title": "...", "body": "...", "link": "/blog/..."}`,
    },
    { role: "user", content: `Write one post for r/${sub.name}.` },
  ];

  // Two tries: a draft with a phrase from BANNED_PHRASES goes back once with the phrases named, then is dropped.
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await askJSON(messages, { temperature: 0.7 });
    const answer = parseJSON<Partial<RedditDraftInput & { link: string }>>(raw);
    const title = answer?.title?.trim();
    const body = answer?.body?.replace(DANGLING, "").trim();
    if (!title || !body || title.length > 300 || body.length < 400) return null;
    const lower = `${title}\n${body}`.toLowerCase().replace(/\u2019/g, "'");
    const found = BANNED_PHRASES.filter((p) => lower.includes(p));
    if (found.length) {
      messages.push({ role: "assistant", content: raw }, { role: "user", content: `Rewrite it without these phrases: ${found.map((p) => `"${p}"`).join(", ")}. Same JSON format.` });
      continue;
    }
    // Only link to a guide that exists.
    const slug = typeof answer?.link === "string" ? answer.link.replace(/^\/blog\//, "") : "";
    const link = posts.some((p) => p.slug === slug) ? `/blog/${slug}` : "/blog";
    return { subreddit: sub.name, title: plainText(title), body: `${plainText(body)}\n\n${disclosure(link)}` };
  }
  return null;
}
