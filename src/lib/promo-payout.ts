import { askJSON, parseJSON } from "@/lib/ai-json";
import { SITE } from "@/lib/promo-week";
import { LinkedInPost } from "@/models/LinkedInPost";

// "Earn on Reblet" posts for LinkedIn: emotional, emoji-heavy posts for students in India about the job hunt,
// ending with the creator payout program. Hand-written drafts go out first; after that the AI writes new ones.
//
// The payout claim stays honest: posts say you can make money once your posts reach a big audience, never that
// posting alone pays, and never an amount, because no amount is set (see src/lib/monetization.ts and the Terms).

const HASHTAGS = [
  "#PlacementSeason #Freshers #EngineeringStudents #JobSearch #IndianStudents",
  "#Placements2027 #OffCampus #FreshersJobs #BTech #JobHunt",
  "#CampusPlacements #CodingInterview #LeetCode #TechCareers #StudentCommunity",
  "#Internship #FinalYear #EngineeringLife #CareerGrowth #Freshers",
  "#OffCampusDrive #SoftwareEngineer #DSA #PlacementPrep #IndianStudents",
  "#JobSearch #Freshers2027 #CSE #InterviewPrep #StudentLife",
];

const EXAMPLE = `Application 1: excited 🤩
Application 50: hopeful 🙏
Application 120: tired 😮‍💨
Application 200: you stop telling people you're applying 🤐

If you're here right now, I want you to know something. 👇

You're not behind. ⏳
You're not the only one. 🫂
And what you've learned getting this far is worth something. Literally. 💡

On Reblet, you can share it AND make money from it. 💰
Grow a real audience with your posts, and you get paid every month. 💸

Help the next person. Get paid for it. 🌱`;

// One moment per post, in turn, so posts written in the same run don't all open the same way.
const MOMENTS = [
  "a phone call from home asking about the job",
  "a rejection email that arrives at midnight",
  "an OA timer running out with one test case failing",
  "watching friends post their offer letters",
  "2 a.m. LeetCode in a hostel room",
  "a recruiter who ghosted after the final round",
  "the walk back after a campus interview went badly",
  "the 200th job application",
  "a stranger's post with the exact OA questions you needed",
  "results day when your name isn't on the list",
  "a parent telling relatives you're 'still preparing'",
  "the first offer after months of trying",
  "explaining a career gap in an interview",
  "an off-campus drive with ten thousand applicants",
  "a junior asking how you cleared your interview",
];

// Money amounts and guarantees the posts must never contain.
const BANNED = /₹|\$|\brs\.?\s?\d|\b\d+\s?(k|lakh|lakhs|lpa|crore)\b|guarantee|per month: \d|easy money|passive income/i;

export function payoutPostText(body: string, n: number) {
  return `${body.trim()}
👉 ${SITE.replace(/^https?:\/\/(www\.)?/, "")}/feed

${HASHTAGS[n % HASHTAGS.length]}`;
}

// A new Earn on Reblet post written by the AI, different from the recent ones. Null when the answer doesn't pass
// the checks (the slot then falls back to another kind of post).
export async function aiPayoutPost(): Promise<string | null> {
  const [recent, made] = await Promise.all([
    LinkedInPost.find({ kind: "payout" }).sort({ createdAt: -1 }).limit(30).select("content").lean() as unknown as Promise<{ content: string }[]>,
    LinkedInPost.countDocuments({ kind: "payout" }),
  ]);
  const openings = recent.map((p) => p.content.split("\n")[0]);
  const answer = parseJSON<{ text?: string }>(
    await askJSON(
      [
        {
          role: "system",
          content: `You write emotional LinkedIn posts for students and freshers in India going through placements, off-campus hiring, internships, OAs and interviews.
Each post:
- Opens with a strong emotional hook in the first one or two lines: a real moment students live (a call from home, a rejection mail, an OA timer running out, watching friends get placed, 2 a.m. LeetCode, a ghosting recruiter, a hostel room after results).
- Short lines, lots of white space, one emoji at the end of most lines. Warm, honest, never cringe.
- Then turns to Reblet (a community where students share interview experiences, OA questions, rejections and wins).
- Ends by saying plainly that you can make money on Reblet, and that it happens once your posts reach a big audience: then Reblet pays you every month. Always say "big audience" or "large audience". Use different wording each time.
Rules: never state or hint at an amount of money, never say posting alone pays, never say "guaranteed", no fake numbers about Reblet or its users, no names of real companies in a negative way, no hashtags, no link (both are added after).
Write it in the voice of the person who runs Reblet. 600 to 1100 characters.
Example of the style:
${EXAMPLE}
Reply as JSON: {"text": "..."}`,
        },
        { role: "user", content: `Write a new one. Build the hook around ${MOMENTS[made % MOMENTS.length]}. Don't repeat these recent openings:\n${openings.join("\n") || "(none yet)"}` },
      ],
      { temperature: 1 }
    )
  );
  // Plain punctuation: no long dashes.
  const text = answer?.text?.trim().replace(/\s*[—–]\s*/g, ", ");
  if (!text || text.length < 300 || text.length > 1500 || /#|https?:|reblet\.com/i.test(text) || BANNED.test(text)) return null;
  if (!/(big|large) audience/i.test(text)) return null;
  return payoutPostText(text, made);
}
