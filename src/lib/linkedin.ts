import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { LinkedInAccount } from "@/models/LinkedInAccount";
import { LinkedInPost } from "@/models/LinkedInPost";

export const LINKEDIN_MAX_CHARS = 3000;

// LinkedIn's Posts API parses `commentary` as "little text"; an unescaped reserved character
// silently cuts the post off at that point, so every reserved character must be backslash-escaped.
const RESERVED = /[\\|{}@[\]()<>#*_~]/g;

function escapeLittleText(text: string) {
  return text.replace(RESERVED, (c) => `\\${c}`);
}

// Plain "#tag" text becomes LinkedIn's hashtag template so tags stay clickable after escaping.
export function toLinkedInCommentary(text: string) {
  const parts: string[] = [];
  let last = 0;
  for (const match of text.matchAll(/(^|\s)#([\p{L}\p{N}_]+)/gu)) {
    const start = (match.index ?? 0) + match[1].length;
    parts.push(escapeLittleText(text.slice(last, start)));
    parts.push(`{hashtag|\\#|${escapeLittleText(match[2])}}`);
    last = start + 1 + match[2].length;
  }
  parts.push(escapeLittleText(text.slice(last)));
  return parts.join("");
}

export type PublishResult = { profile: string; name: string; success: boolean; error?: string; postUrn?: string };

const API_HEADERS = { "Content-Type": "application/json", "X-Restli-Protocol-Version": "2.0.0", "LinkedIn-Version": "202610" };
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
// No LinkedIn call may hang a publish: a post stuck half-way can't tell whether it went out.
const CALL_TIMEOUT_MS = 30_000;
// A post still "publishing" after this long was cut off part-way (the server stopped mid-publish).
const STUCK_AFTER_MS = 10 * 60 * 1000;

// Downloads an attached image once; only our own R2 bucket is ever fetched.
async function loadImage(url: string): Promise<Buffer> {
  const base = process.env.CLOUDFLARE_R2_PUBLIC_URL;
  if (!base || !url.startsWith(`${base}/linkedin/`)) throw new Error("The image isn't one of ours");
  const res = await fetch(url, { signal: AbortSignal.timeout(CALL_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Couldn't load the image (${res.status})`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > IMAGE_MAX_BYTES) throw new Error("The image is over 10 MB");
  return bytes;
}

// LinkedIn images belong to the member who posts them, so each account uploads its own copy: ask for an upload
// slot, send the bytes, and get back the image's URN to attach to the post.
async function uploadImage(token: string, linkedinId: string, bytes: Buffer): Promise<string> {
  const init = await fetch("https://api.linkedin.com/rest/images?action=initializeUpload", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, ...API_HEADERS },
    body: JSON.stringify({ initializeUploadRequest: { owner: `urn:li:person:${linkedinId}` } }),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
  });
  if (!init.ok) throw new Error(`Image upload couldn't start (${init.status})`);
  const { value } = (await init.json()) as { value?: { uploadUrl?: string; image?: string } };
  if (!value?.uploadUrl || !value.image) throw new Error("Image upload couldn't start");
  const put = await fetch(value.uploadUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/octet-stream" },
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS * 2),
  });
  if (!put.ok) throw new Error(`Image upload failed (${put.status})`);
  return value.image;
}

type Poll = { question: string; options: string[] };

// Each post goes to one account: the one its profile names, or, when that one isn't connected or has expired, the
// other one, so a post never goes out twice across accounts and never misses its slot.
async function publishToAccounts(content: string, image: { url: string; alt: string } | undefined, poll: Poll | undefined, profile: string): Promise<PublishResult[]> {
  const live = (await LinkedInAccount.find({ profileKey: { $in: ["personal1", "personal2"] } }).sort({ updatedAt: -1 })).filter((a) => new Date(a.expiresAt) > new Date());
  const pick = live.find((a) => a.profileKey === profile) ?? live[0];
  const connected = pick ? [pick] : [];
  if (connected.length === 0) {
    return [{ profile: "-", name: "LinkedIn", success: false, error: "No connected LinkedIn accounts" }];
  }

  let bytes: Buffer | null = null;
  if (image) {
    try {
      bytes = await loadImage(image.url);
    } catch (err) {
      const error = err instanceof Error ? err.message : "Couldn't load the image";
      return connected.map((a) => ({ profile: a.profileKey, name: a.name, success: false, error }));
    }
  }

  const commentary = toLinkedInCommentary(content);
  const results: PublishResult[] = [];
  for (let i = 0; i < connected.length; i++) {
    const account = connected[i];
    try {
      let media: { id: string; altText: string } | null = null;
      if (bytes && image) {
        try {
          media = { id: await uploadImage(account.accessToken, account.linkedinId, bytes), altText: image.alt.slice(0, 300) };
        } catch (err) {
          results.push({ profile: account.profileKey, name: account.name, success: false, error: err instanceof Error ? err.message : "Image upload failed" });
          continue;
        }
      }
      const res = await fetch("https://api.linkedin.com/rest/posts", {
        method: "POST",
        headers: { Authorization: `Bearer ${account.accessToken}`, ...API_HEADERS },
        body: JSON.stringify({
          ...(media ? { content: { media } } : poll ? { content: { poll: pollContent(poll) } } : {}),
          author: `urn:li:person:${account.linkedinId}`,
          // A trailing zero-width space keeps LinkedIn from rejecting the same text as a duplicate on the second account.
          commentary: i === 0 ? commentary : `${commentary}\n​`,
          visibility: "PUBLIC",
          distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
          lifecycleState: "PUBLISHED",
          isReshareDisabledByAuthor: false,
        }),
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      if (res.ok) {
        const postUrn = res.headers.get("x-restli-id") ?? res.headers.get("x-linkedin-id") ?? undefined;
        results.push({ profile: account.profileKey, name: account.name, success: true, postUrn });
      } else {
        const body = await res.text();
        let message = body;
        try {
          const json = JSON.parse(body);
          message = json.message || json.error || body;
        } catch {}
        results.push({ profile: account.profileKey, name: account.name, success: false, error: message });
      }
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      results.push({ profile: account.profileKey, name: account.name, success: false, error: timedOut ? "LinkedIn didn't answer in time. Check your profile before retrying." : "Network error" });
    }
  }
  return results;
}

// LinkedIn polls: a question up to 140 characters and 2 to 4 options up to 30 each, open for three days.
function pollContent(poll: Poll) {
  return {
    question: poll.question.slice(0, 140),
    options: poll.options.slice(0, 4).map((text) => ({ text: text.slice(0, 30) })),
    settings: { duration: "THREE_DAYS" },
  };
}

// Claims the post first so a manual publish and the scheduler can never send the same post twice.
export async function publishPost(postId: string, allowedStatuses: string[]) {
  await connectDB();
  const post = await LinkedInPost.findOneAndUpdate(
    { _id: postId, status: { $in: allowedStatuses } },
    { $set: { status: "publishing" } },
    { returnDocument: "after" }
  );
  if (!post) return { claimed: false as const };

  if (post.content.length > LINKEDIN_MAX_CHARS) {
    post.status = "failed";
    post.lastError = `Post is over ${LINKEDIN_MAX_CHARS} characters`;
    await post.save();
    return { claimed: true as const, post, results: [] as PublishResult[] };
  }

  const poll = post.poll?.options?.length >= 2 ? { question: post.poll.question, options: [...post.poll.options] } : undefined;
  const results = await publishToAccounts(post.content, post.image ? { url: post.image, alt: post.imageAlt || "" } : undefined, poll, post.profile);
  const anySuccess = results.some((r) => r.success);
  const failures = results.filter((r) => !r.success);
  const outcome = {
    status: anySuccess ? "posted" : "failed",
    ...(anySuccess ? { postedAt: new Date() } : {}),
    publishedUrns: results.flatMap((r) => (r.success && r.postUrn ? [r.postUrn] : [])),
    lastError: failures.length ? failures.map((f) => `${f.name}: ${f.error}`).join("; ") : null,
  };
  // Written straight to the database: once LinkedIn has the post, nothing in our own schema may stop the result
  // being recorded, or the post sits on "publishing" forever.
  await LinkedInPost.updateOne({ _id: post._id }, { $set: outcome });
  Object.assign(post, outcome, { lastError: outcome.lastError ?? undefined });
  return { claimed: true as const, post, results };
}

const DUE_BATCH = 5;

export async function publishDuePosts() {
  await connectDB();
  // Posts cut off part-way are shown as failed, so they can be checked on LinkedIn and retried by hand.
  await LinkedInPost.updateMany(
    { status: "publishing", updatedAt: { $lt: new Date(Date.now() - STUCK_AFTER_MS) } },
    { $set: { status: "failed", lastError: "Publishing stopped part-way, so it may or may not be on LinkedIn. Check your profile before retrying." } }
  );
  const due = await LinkedInPost.find({ status: "scheduled", scheduledFor: { $lte: new Date() } })
    .sort({ scheduledFor: 1 })
    .limit(DUE_BATCH)
    .select("_id")
    .lean();

  const published: string[] = [];
  const failed: { id: string; error?: string }[] = [];
  for (const { _id } of due) {
    const outcome = await publishPost(String(_id), ["scheduled"]);
    if (!outcome.claimed) continue;
    if (outcome.post.status === "posted") published.push(String(_id));
    else failed.push({ id: String(_id), error: outcome.post.lastError });
  }
  return { checked: due.length, published, failed };
}

const SCHEDULER_LOCK_ID = "linkedin-scheduler";
const SCHEDULER_MIN_GAP_MS = 60_000;

// Opportunistic trigger from site traffic: runs at most once a minute across all instances,
// so scheduled posts go out on time even when the external cron is late or skipped.
export async function maybePublishDuePosts() {
  await connectDB();
  const locks = mongoose.connection.collection<{ _id: string; lastRunAt: Date }>("schedulerlocks");
  const now = new Date();
  try {
    await locks.findOneAndUpdate(
      { _id: SCHEDULER_LOCK_ID, lastRunAt: { $lt: new Date(now.getTime() - SCHEDULER_MIN_GAP_MS) } },
      { $set: { lastRunAt: now } },
      { upsert: true }
    );
  } catch (err) {
    // A duplicate-key error means another request holds the lock (ran within the last minute).
    if ((err as { code?: number }).code === 11000) return null;
    throw err;
  }
  const hasDue = await LinkedInPost.exists({ status: "scheduled", scheduledFor: { $lte: now } });
  return hasDue ? publishDuePosts() : null;
}
