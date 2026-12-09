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

const disclosure = (path: string) =>
  `*Disclosure: I run Reblet, a free community where students share OA questions, interview experiences and offers. The longer version of this, with templates, is at reblet.com${path} if it helps. Happy to answer questions here.*`;

// The hand-written first drafts, added once each (in order) before the AI writes new ones.
export const SEED_DRAFTS: RedditDraftInput[] = [
  {
    subreddit: "developersIndia",
    title: "A simple system for off-campus job hunting as a fresher: tracker, referrals and a weekly routine",
    body: `Off-campus hiring isn't harder than campus placement, it's just less organised. Nobody tells you when a drive opens, so you lose track of what you applied to, miss OA links and forget who referred you. Here's a setup that keeps it manageable.

**1. Make a target list (once)**

- 10-15 dream companies: apply with a referral only.
- 20-30 good fits (mid-size product companies, funded startups): apply directly, add referrals where you can.
- 10+ safety options, including the big service companies' national hiring drives.

**2. Track every application in one table**

Company | Role | Source | Applied | Referral | Status | Next step
---|---|---|---|---|---|---
Example Labs | SDE 1 | Careers page | 2 Dec | Alumni | OA received | Attempt by 6 Dec

Use the same status words every time: Wishlist, Applied, OA, Interview, Offer, Rejected, No response.

**3. Ask for referrals properly**

Name the exact role and job ID, give one line of proof (a project with a number), attach your resume and ask a yes-or-no question: "Would you be comfortable referring me?" Follow up once after 5-7 working days, then move on. "Please refer me for any opening" almost never works.

**4. A weekly routine**

- Mon: check careers pages of your target list, add new roles
- Tue: 3-5 referral requests, apply to good fits
- Wed: timed OA practice (2-3 problems in 90 minutes)
- Thu: core subjects (OS, DBMS, CN, OOP), apply to new roles
- Fri: project polish or a mock interview
- Sun: update the tracker, follow up on applications older than 2 weeks

**5. Watch for scams**

Real companies don't charge you for training, registration, a laptop or a "security deposit". If there's an offer without an interview, check the opening on the company's official careers page.

The tracker matters more than it sounds. Most people who stay organised for 2-3 months get interviews, and most people who get enough interviews get an offer.

${disclosure("/blog/off-campus-placement-guide-freshers-india")}`,
  },
  {
    subreddit: "csMajors",
    title: "The OA patterns that come up most, plus a 4-week prep plan and test-day checklist",
    body: `Online assessments are the first filter for most internship and new grad roles, and they're more predictable than they feel. Most problems are a standard pattern wrapped in a long story. These cover the majority of what shows up for interns and new grads:

- **Hashing:** count pairs, find duplicates, group things
- **Two pointers:** pair sums in sorted arrays, partitioning
- **Sliding window:** longest/shortest substring or subarray with a condition
- **Prefix sums:** many range-sum or count queries
- **Sorting + greedy:** intervals, scheduling, minimum cost
- **Binary search on the answer:** "minimum capacity/time that works"
- **BFS/DFS:** grids, islands, shortest path in unweighted graphs
- **Heaps:** k largest, merging, scheduling
- **DP:** 1D and 2D basics (climbing, paths, knapsack)
- **Simulation/strings:** follow the rules exactly, edge cases

**4-week plan (about 2 hours a day)**

1. Week 1: arrays, strings, hashing, two pointers, prefix sums. Learn your language's standard library cold (sorting with keys, heaps, maps).
2. Week 2: sliding window, greedy, binary search on the answer, stacks. Start timing: 25 min per medium.
3. Week 3: graphs (BFS, DFS, topo sort, union find) and DP basics.
4. Week 4: 3-4 full mocks, 2-3 problems in 90 minutes in one sitting, then review every mistake.

**Test day**

- Read every problem first, start with the one you're most confident about.
- Check constraints: around 10^5 elements usually means O(n log n) or better.
- Get a correct solution before an optimal one. Partial test cases still count.
- Test edge cases yourself: empty, single element, duplicates, negatives, huge values, overflow.
- Stuck for 20 minutes? Move on and come back. Submit brute force for small cases rather than nothing.

Write down the problems (in your own words) right after each OA. Patterns repeat across companies more than you'd expect.

${disclosure("/blog/how-to-prepare-for-online-assessments-coding-tests")}`,
  },
  {
    subreddit: "EngineeringStudents",
    title: "For EE/ECE/CompE students: how to land an embedded software or firmware internship",
    body: `Embedded internships get far fewer applicants than general software ones, and EE/ECE/CompE students are often the strongest candidates because they already understand the hardware side. What companies actually test:

**Must-have**

- C: pointers, memory layout, bit manipulation, structs, \`volatile\`, \`static\`, stack vs heap
- Architecture basics: registers, memory-mapped I/O, interrupts, endianness
- Protocols: UART, I2C, SPI (CAN for automotive)
- Debugging: a debugger, datasheets, reasoning about timing

**Strong plus**

- C++, an RTOS (FreeRTOS or Zephyr), embedded Linux, Python for test scripts, using a scope and logic analyser

**Projects that stand out (on real hardware)**

1. A sensor driver over I2C or SPI written from the datasheet, without a library
2. An RTOS app with several tasks sharing data safely, with measured timing
3. A low-power battery sensor: report the current draw before and after your changes
4. A motor or robot controller with PWM, encoders and a PID loop

Put the hardware in the title ("STM32 weather station with FreeRTOS", not "weather project") and write down what broke and how you debugged it. That's what interviewers ask about.

**Common interview questions**

- What does \`volatile\` do and when do you need it?
- Set, clear and toggle a bit in a register
- What should and shouldn't you do in an interrupt handler?
- I2C vs SPI vs UART: when would you pick each?
- Mutex vs semaphore; protecting data shared between a task and an ISR
- How would you debug a device that resets randomly?
- Implement a ring buffer in C

Big companies usually open summer internships from August to November, and Canadian co-ops (including 12-16 month placements) hire about one term ahead.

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
The post must stand on its own: a practical guide, checklist, template or breakdown someone would save, written plainly like a helpful student or engineer. Use Reddit markdown (bold, lists, simple tables). 1,200 to 2,200 characters.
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
  return { subreddit: sub.name, title, body: `${body}\n\n${disclosure(link)}` };
}
