import { askJSON, parseJSON } from "@/lib/ai-json";
import { SITE } from "@/lib/promo-week";
import { LinkedInPost } from "@/models/LinkedInPost";

// Short posts about Reblet for students and new grads in India, each with its own picture (a headline card). The
// hand-written ones go out first, in order; after that the AI writes new ones in the same style from the same facts.

export type AboutPost = { headline: string; text: string; path: string };

export const ABOUT_POSTS: AboutPost[] = [
  {
    headline: "Placement season, in one place",
    text: "Placement season is a lot to keep track of. Reblet Notes gives you free pages for your prep plan, applications and interview notes, and you can share any page with a link.",
    path: "/notes",
  },
  {
    headline: "Ask the question you're scared to ask",
    text: "Not sure how to prepare for your first interview? Ask on the Reblet feed. Students and working engineers answer there.",
    path: "/feed",
  },
  {
    headline: "Your DSA notes, finally organised",
    text: "Keep your DSA notes, to-do lists and mock interview logs together on Reblet Notes. It's free.",
    path: "/notes",
  },
  {
    headline: "Share the win, however small",
    text: "Cleared an OA? Got your first internship? Post it on Reblet. Everyone there is going through the same thing.",
    path: "/feed",
  },
  {
    headline: "How good is your portfolio?",
    text: "Paste your portfolio, GitHub or resume link on Reblet and get a score with what to fix first.",
    path: "/rank",
  },
  {
    headline: "One link for your whole prep sheet",
    text: "Made a good DSA sheet or interview prep page? Share it with your whole batch with one link.",
    path: "/notes",
  },
  {
    headline: "System design, drawn by hand",
    text: "I post a hand-drawn system design here most days: UPI, IRCTC Tatkal, Hotstar and more. Each one opens as a full page on Reblet with numbered steps.",
    path: "",
  },
  {
    headline: "Talk to engineers, not just recruiters",
    text: "Reblet has messages. Reach out to someone who works where you want to work and ask how they got in.",
    path: "/feed",
  },
  {
    headline: "Draw it right next to your notes",
    text: "Any Reblet notes page can hold a drawing. Sketch a system design, a flowchart or a DP table right beside your notes.",
    path: "/notes",
  },
  {
    headline: "Stuck on a concept? Post it.",
    text: "Post your question on the Reblet feed. If nobody has answered it after a while, Reblet's assistant replies with a first answer.",
    path: "/feed",
  },
  {
    headline: "Interview tomorrow?",
    text: "Make a one-page revision sheet on Reblet Notes tonight: OOP, DBMS, OS, CN. Share it with friends who have the same interview.",
    path: "/notes",
  },
  {
    headline: "Built for students and freshers",
    text: "Reblet is for students and new grads in tech: a community feed, free notes and reviewed software jobs. One account for all three.",
    path: "",
  },
  {
    headline: "Remote software jobs, checked by hand",
    text: "Every job on Reblet is reviewed before it goes live. No spam, no duplicates, no ghost listings.",
    path: "/jobs/remote",
  },
  {
    headline: "Plan your week in two minutes",
    text: "To-do lists, checklists and tables on Reblet Notes. Free, works on your phone, nothing to install.",
    path: "/notes",
  },
  {
    headline: "Learn in public",
    text: "Post one thing you learned today on Reblet. One line is enough. It adds up faster than you think.",
    path: "/feed",
  },
  {
    headline: "Your notes have AI built in",
    text: "On Reblet Notes you can ask AI to summarise a page, explain a part you don't get, or tidy up your writing.",
    path: "/notes",
  },
  {
    headline: "Keep a mock interview log",
    text: "After every mock interview, write down the question, what went wrong and what to fix. Patterns show up fast. Reblet Notes works well for it.",
    path: "/notes",
  },
  {
    headline: "Found a good video? Share it.",
    text: "Post a YouTube link on Reblet and it plays right in the feed, with the discussion underneath.",
    path: "/feed",
  },
  {
    headline: "Your placement notes can help a junior",
    text: "The notes you made for placements could save a junior weeks. Share the page from Reblet Notes with one link.",
    path: "/notes",
  },
  {
    headline: "Ask a senior",
    text: "Questions about your first job, your offer or switching teams? Ask on the Reblet feed. Working engineers answer.",
    path: "/feed",
  },
  {
    headline: "Final year project, on one page",
    text: "Plan your final year project on Reblet Notes: milestones, tasks and a drawing of the architecture, all on one page.",
    path: "/notes",
  },
  {
    headline: "Free templates, every day",
    text: "Most days I post a free template here: placement tracker, DSA plan, offer comparison sheet. Each one is a Reblet page you can open and use.",
    path: "",
  },
  {
    headline: "Applying abroad?",
    text: "Reblet lists software engineering internships and new grad roles in the US and Canada, reviewed and updated daily.",
    path: "/jobs/internships",
  },
  {
    headline: "Notes, a community and jobs",
    text: "Notes for your prep, a feed for your questions, and jobs when you're ready. That's Reblet.",
    path: "",
  },
  // Prep in Public: asking people to post on the feed (docs/marketing/feed-posting-campaign.md). Keep new posts at
  // the end: posted ones are tracked by their position in this list.
  {
    headline: "Five things to post this week",
    text: "Monday an OA you took, Tuesday a resource, Wednesday a question, Thursday an interview experience, Friday a win. All on the Reblet feed.",
    path: "/feed",
  },
  {
    headline: "Took an OA today?",
    text: "Post the questions you remember on the Reblet feed. The next person taking that OA gets a head start, and you get help with the ones you couldn't solve.",
    path: "/feed",
  },
  {
    headline: "Your interview is their cheat sheet",
    text: "Write down what you were asked, round by round, and post it on Reblet. It helps the next batch more than any course.",
    path: "/feed",
  },
  {
    headline: "Rejected? Post about it",
    text: "Rejections are part of placement season, not the end of it. Share what happened on Reblet and people who've been there reply with what helped them.",
    path: "/feed",
  },
  {
    headline: "Every Friday, share one win",
    text: "First hard problem solved, an OA cleared, a reply from a recruiter. Post it on the Reblet feed on Friday. Small wins count.",
    path: "/feed",
  },
  {
    headline: "Found a resource that helped?",
    text: "A playlist, a DSA sheet, a post that finally made DP click. Share it on the Reblet feed so your batch finds it too.",
    path: "/feed",
  },
  {
    headline: "Ask before the round, not after",
    text: "Not sure what a round looks like? Ask on the Reblet feed. Students and working engineers answer, and if nobody does, an assistant replies.",
    path: "/feed",
  },
  {
    headline: "Got the offer? Tell your juniors",
    text: "Post your offer on Reblet: the role, the rounds and what you prepared. It shows the next batch the path is real.",
    path: "/feed",
  },
  {
    headline: "Prep in public",
    text: "Post what you're preparing this week on the Reblet feed. Writing it down keeps you consistent, and people preparing for the same companies find you.",
    path: "/feed",
  },
  {
    headline: "Share your prep page with your batch",
    text: "Made a good prep page in Reblet Notes? Post the link on the Reblet feed so others preparing for the same rounds can use it.",
    path: "/feed",
  },
];

export function aboutPostText(p: AboutPost) {
  return `${p.text.trim()}

${SITE}${p.path}`;
}

const FACTS = `Reblet (reblet.com) is for students and new grads in tech.
- Feed: post questions, wins and what you learned; students and working engineers reply; an assistant answers questions nobody answered; YouTube links play in the feed; direct messages.
- Notes (/notes): free pages, to-do lists, checklists, tables, code blocks, hand drawings (sketches) on any page, AI to summarise/explain/improve writing, share any page with a link.
- Rank (/rank): paste a portfolio, GitHub or resume link and get a score with tips.
- Jobs (/jobs): software engineering internships and new grad roles in the US and Canada, plus remote roles; every job reviewed by hand, updated daily.
- The account posting this shares a hand-drawn system design and a free notes template most days.`;

// The next post about Reblet: the first hand-written one not posted yet, then new ones from the AI. `ref` marks
// which it was ("about-3", or "about-ai").
export async function nextAboutPost({ allowAI = true } = {}): Promise<(AboutPost & { ref: string }) | null> {
  const used = new Set(await LinkedInPost.distinct("ref", { kind: "about" }));
  const i = ABOUT_POSTS.findIndex((_, n) => !used.has(`about-${n}`));
  if (i >= 0) return { ...ABOUT_POSTS[i], ref: `about-${i}` };
  if (!allowAI) return null;

  const recent = ((await LinkedInPost.find({ kind: "about" }).sort({ createdAt: -1 }).limit(40).select("content").lean()) as unknown as { content: string }[]).map(
    (p) => p.content.split("\n")[0]
  );
  const examples = ABOUT_POSTS.slice(0, 8).map((p) => JSON.stringify({ headline: p.headline, text: p.text, path: p.path })).join("\n");
  const answer = parseJSON<Partial<AboutPost>>(
    await askJSON(
      [
        {
          role: "system",
          content: `You write very short LinkedIn posts about Reblet for students and freshers in India (placements, off-campus, internships, DSA, interviews).
Only use these facts, never invent features or numbers:
${FACTS}
Write like a person, plainly. One or two sentences, under 200 characters. No emoji, no hashtags, no "Excited to", no questions to the reader at the end, no exclamation marks.
headline: under 40 characters, shown big on the post's picture. path: the page to link ("", "/feed", "/notes", "/rank", "/jobs", "/jobs/remote").
Examples:
${examples}
Reply as JSON: {"headline": "...", "text": "...", "path": "..."}`,
        },
        { role: "user", content: `Write a new one, about a different angle from these recent posts:\n${recent.join("\n")}` },
      ],
      { temperature: 0.9 }
    )
  );
  const headline = answer?.headline?.trim();
  const text = answer?.text?.trim();
  const path = ["", "/feed", "/notes", "/rank", "/jobs", "/jobs/remote"].includes(answer?.path ?? "x") ? answer!.path! : "";
  if (!headline || !text || headline.length > 48 || text.length > 260 || /#|!/.test(text)) return null;
  return { headline, text, path, ref: "about-ai" };
}
