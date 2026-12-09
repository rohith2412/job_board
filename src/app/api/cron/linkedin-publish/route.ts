import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { publishDuePosts } from "@/lib/linkedin";
import { runAutopilot } from "@/lib/linkedin-autopilot";
import { answerUnansweredQuestions, runContentBots } from "@/lib/feed-bots";
import { fillRedditDrafts } from "@/lib/reddit-drafts";

export const maxDuration = 300;

// Called on a schedule; publishes every scheduled post whose time has come.
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || req.headers.get("authorization")?.trim() !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const published = await publishDuePosts();
  // Refill the queue after publishing so the next days always have posts lined up.
  const autopilot = await runAutopilot().catch((err) => ({ error: err instanceof Error ? err.message : String(err) }));
  // Feed: each AI account's daily post, and answers to student questions nobody replied to.
  const feedBots = await runContentBots().catch((err) => ({ error: err instanceof Error ? err.message : String(err) }));
  const assistant = await answerUnansweredQuestions().catch((err) => ({ error: err instanceof Error ? err.message : String(err) }));
  // Reddit: a new draft for the admin to review each hour (never posted automatically).
  const redditDrafts = await fillRedditDrafts().catch((err) => ({ error: err instanceof Error ? err.message : String(err) }));
  return NextResponse.json({ ...published, autopilot, feedBots, assistant, redditDrafts });
}
