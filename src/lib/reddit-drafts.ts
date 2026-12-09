import { connectDB } from "@/lib/mongodb";
import { askJSON, parseJSON } from "@/lib/ai-json";
import { getAllPosts } from "@/lib/blog";
import { RedditDraft } from "@/models/RedditDraft";

// Reddit posts for the admin to review and send by hand. Each one is a useful, self-contained guide for a
// subreddit, with a short disclosure and one link to Reblet at the end. Nothing here posts to Reddit: the admin
// page opens Reddit's own post form with the draft filled in.

import type { RedditDraftInput } from "@/lib/reddit-links";

// Subreddits worth writing for, with what each one cares about. Every subreddit has its own rules on
// self-promotion, so the admin page links to them next to each draft.
export const SUBREDDITS: { name: string; audience: string }[] = [
  { name: "developersIndia", audience: "Indian developers and students: placements, off-campus hiring, freshers, DSA, interviews at Indian product companies" },
  { name: "csMajors", audience: "CS students, mostly US: internships, new grad recruiting, OAs, LeetCode, offers" },
  { name: "EngineeringStudents", audience: "engineering students of all branches: internships, studying, projects, career choices" },
  { name: "cscareerquestions", audience: "people starting or changing a software career: job search, interviews, offers, early career" },
  { name: "Indian_Academia", audience: "Indian college students: placements, internships, higher studies, campus life" },
  { name: "internships", audience: "students looking for internships in any field, mostly tech and engineering" },
];

// Reddit's post form shows formatting codes like **bold** as raw symbols when text arrives through a link, and
// heavy formatting reads as AI-written anyway. So drafts are plain text: short paragraphs and simple "- " lists.
const disclosure = (path: string) =>
  `Full disclosure: I run reblet.com, a free site where students share OA questions, interview experiences and offers. There's a longer version of this with templates at reblet.com${path} if it's useful. Happy to answer questions in the comments.`;

// Strips formatting codes from text so it reads cleanly in Reddit's editor.
export function plainText(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,;:!?)])/g, "$1$2")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*\|?\s*-{3,}.*$/gm, "")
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

A setup that keeps it manageable:

Pick your companies once. Around 10-15 you'd really like to work at (go through referrals for these), 20-30 good-fit product companies and funded startups (apply directly, add a referral when you can), and a few safer options like the big service companies' national hiring drives.

Keep one tracker. A sheet with company, role, where you found it, date applied, who referred you, status and next step. Use the same few status words every time (applied, OA, interview, offer, rejected, no reply) so you can sort it. Sounds boring, but it's what stops you missing an OA link that went to spam.

Ask for referrals with something specific: the exact role and job ID, one line about a project you built, your resume, and a simple "would you be comfortable referring me?". Follow up once after a week, then let it go. "Please refer me for any opening" rarely gets a reply.

Have a weekly rhythm instead of random bursts:
- Mon: check careers pages on your list, add new roles
- Tue: send 3-5 referral requests, apply to the good fits
- Wed: one timed OA practice (2-3 problems in 90 minutes)
- Thu: core subjects (OS, DBMS, CN, OOP)
- Fri: improve a project or do a mock interview
- Sun: update the tracker, follow up on anything older than two weeks

One warning: a real company won't ask you to pay for training, registration, a laptop or a "security deposit". If an offer shows up without an interview, find the role on the company's own careers page before doing anything.

${disclosure("/blog/off-campus-placement-guide-freshers-india")}`,
  },
  {
    subreddit: "csMajors",
    title: "Most OA problems are one of about ten patterns. A 4-week plan to get comfortable with them",
    body: `OAs feel random at first, but after a while you notice most problems are a familiar pattern hidden inside a long story about trucks or servers. For intern and new grad OAs, these come up again and again:

- hashing (counting, duplicates, grouping)
- two pointers and sliding window
- prefix sums for range queries
- sorting plus a greedy choice (intervals, scheduling)
- binary search on the answer ("smallest capacity that works")
- BFS/DFS on grids and graphs
- heaps for top-k and scheduling
- basic 1D and 2D DP
- careful simulation and string handling

With about 2 hours a day, four weeks is enough to get solid:

Week 1: arrays, strings, hashing, two pointers, prefix sums. Also learn your language's standard library properly (custom sorts, heaps, maps). It saves a lot of time under pressure.

Week 2: sliding window, greedy, binary search on the answer, stacks. Start timing yourself, around 25 minutes for a medium.

Week 3: graphs (BFS, DFS, topological sort, union find) and DP basics.

Week 4: full mock OAs. 2-3 problems in 90 minutes in one sitting, then go through every mistake.

On the day:
- read all the problems first and start with the one you're surest about
- check the constraints, around 10^5 elements usually means you need O(n log n) or better
- a correct slow solution beats an unfinished fast one, partial test cases still count
- test edge cases yourself: empty input, one element, duplicates, negatives, overflow
- stuck for 20 minutes? Move on and come back

${disclosure("/blog/how-to-prepare-for-online-assessments-coding-tests")}`,
  },
  {
    subreddit: "EngineeringStudents",
    title: "For EE/ECE/CompE students looking at embedded or firmware internships: what they actually test",
    body: `Embedded roles tend to get less attention than general software ones, and EE, ECE and CompE students are often better placed for them than they think, because the hardware side is already familiar.

C gets tested more than anything: pointers, memory layout, bit manipulation, structs, what volatile and static do, stack vs heap. After that, how a microcontroller works (registers, memory-mapped I/O, interrupts, endianness), the common protocols (UART, I2C, SPI, plus CAN if you're looking at automotive), and how you debug with a datasheet and a debugger. C++, an RTOS like FreeRTOS or Zephyr, embedded Linux and being comfortable with a scope or logic analyser are all a strong plus.

Projects on real hardware stand out much more than simulations. A few that work well:
- a sensor driver over I2C or SPI written from the datasheet, without a library
- an RTOS project with a few tasks sharing data safely
- a battery-powered sensor where you measured the current draw before and after optimising it
- a motor or small robot controller with PWM, encoders and a PID loop

Name the hardware in the project title ("STM32 weather station on FreeRTOS" says a lot more than "weather project"), and write down what broke and how you found it. That's what interviewers tend to dig into.

Questions that come up a lot:
- what does volatile do, and when do you need it?
- set, clear and toggle a bit in a register
- what should you avoid doing inside an interrupt handler?
- when would you pick I2C vs SPI vs UART?
- mutex vs semaphore, and protecting data shared with an ISR
- how would you debug a board that resets at random?
- write a ring buffer in C

Big companies usually open summer internships between August and November, and Canadian co-ops (including 12-16 month ones) hire roughly a term ahead.

${disclosure("/blog/embedded-software-engineering-internships-guide")}`,
  },
];

const FACTS = `Reblet (reblet.com) is a free platform for students and new grads in tech.
- Feed (/feed): students and working engineers post questions, OA questions, interview experiences, offers, rejections, resources and wins.
- Notes (/notes): free pages, to-do lists, tables, code blocks, drawings, AI writing help, share any page with a link.
- Rank (/rank): paste a portfolio, GitHub or LinkedIn link and get a score with tips.
- Jobs (/jobs): reviewed software engineering internships and new grad roles in the US and Canada, plus remote roles.`;

// Adds the next hand-written draft not added yet; once they're all in, the AI writes a new draft every hour while
// fewer than five are waiting, so they don't pile up when nobody is reviewing. Called from the hourly cron.
export async function fillRedditDrafts({ allowAI = true } = {}) {
  await connectDB();
  await refreshWaitingDrafts();
  const refs = new Set<string>(await RedditDraft.distinct("ref"));
  const seed = SEED_DRAFTS.findIndex((_, i) => !refs.has(`seed-${i}`));
  if (seed >= 0) {
    await RedditDraft.create({ ...SEED_DRAFTS[seed], ref: `seed-${seed}` });
    return { added: `seed-${seed}` };
  }

  const waiting = await RedditDraft.countDocuments({ status: "draft" });
  if (waiting >= 5) return { added: null, reason: "5 drafts already waiting" };
  const latest = (await RedditDraft.findOne({ ref: "ai" }).sort({ createdAt: -1 }).select("createdAt").lean()) as { createdAt?: Date } | null;
  if (latest?.createdAt && Date.now() - new Date(latest.createdAt).getTime() < 50 * 60 * 1000) return { added: null, reason: "one an hour" };
  if (!allowAI) return { added: null, reason: "AI off" };

  const draft = await writeDraft();
  if (!draft) return { added: null, reason: "AI gave no usable draft" };
  await RedditDraft.create({ ...draft, ref: "ai" });
  return { added: "ai", subreddit: draft.subreddit };
}

// Drafts written before they became plain text still have formatting codes in them: hand-written ones get the
// current text, the rest are cleaned. Once none are left this finds nothing.
export async function refreshWaitingDrafts() {
  const old = (await RedditDraft.find({ status: "draft", body: /\*\*/ }).select("ref body").lean()) as unknown as { _id: unknown; ref: string; body: string }[];
  for (const d of old) {
    const seed = /^seed-(\d+)$/.exec(d.ref);
    const fresh = seed ? SEED_DRAFTS[Number(seed[1])] : undefined;
    const update = fresh ? { title: fresh.title, body: fresh.body } : { body: plainText(d.body) };
    await RedditDraft.updateOne({ _id: d._id }, { $set: update });
  }
}

async function writeDraft(): Promise<RedditDraftInput | null> {
  // Spread drafts across subreddits: pick the one used least recently.
  const recent = (await RedditDraft.find().sort({ createdAt: -1 }).limit(30).select("subreddit title").lean()) as unknown as { subreddit: string; title: string }[];
  const sub = [...SUBREDDITS].sort((a, b) => lastUse(a.name) - lastUse(b.name))[0];
  function lastUse(name: string) {
    const i = recent.findIndex((r) => r.subreddit === name);
    return i === -1 ? -1 : recent.length - i;
  }
  const guides = getAllPosts().map((p) => `/blog/${p.slug}: ${p.title}`).join("\n");

  const answer = parseJSON<Partial<RedditDraftInput & { link: string }>>(
    await askJSON(
      [
        {
          role: "system",
          content: `You write genuinely useful Reddit text posts for r/${sub.name} (${sub.audience}).
The post must stand on its own: a practical guide, checklist, template or breakdown someone would save, written like a helpful student or engineer talking to peers, not like an article. 1,200 to 2,200 characters.
Plain text only: no **bold**, no italics, no # headings, no tables, no backticks. Short paragraphs, and at most two simple lists with lines starting "- ".
Write naturally: vary sentence length, use contractions, no bold labels followed by colons, no em dashes, and none of these phrases: "here's", "let's dive", "game-changer", "in conclusion", "whether you're", "navigating", "landscape", "crucial", "key takeaways".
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
      ],
      { temperature: 0.7 }
    )
  );
  const title = answer?.title?.trim();
  const body = answer?.body?.trim();
  if (!title || !body || title.length > 300 || body.length < 400) return null;
  const link = typeof answer?.link === "string" && /^\/blog\/[a-z0-9-]+$/.test(answer.link) ? answer.link : "/blog";
  return { subreddit: sub.name, title: plainText(title), body: `${plainText(body)}\n\n${disclosure(link)}` };
}
