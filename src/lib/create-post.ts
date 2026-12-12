import { randomUUID } from "crypto";
import { connectDB } from "@/lib/mongodb";
import { uploadToR2 } from "@/lib/r2";
import { DAILY_POST_LIMIT, MAX_IMAGE_BYTES, processPhoto } from "@/lib/social";
import { Post, POST_IMAGES_MAX, POST_TEXT_MAX } from "@/models/Post";
import { classifyTopic, isTopic } from "@/lib/topics";
import { findCommunityById, isCommunityMember } from "@/lib/communities";
import { firstYouTubeVideo } from "@/lib/youtube";
import { Community } from "@/models/Community";

type Created = { ok: true; post: InstanceType<typeof Post> } | { ok: false; error: string; status: number };

// Checks and saves a new feed post from the composer's form (text, optional photos and topic) for one author.
// Used by the feed's own composer and by the admin's Team page, so both follow the same rules.
// With a "community" id the post goes into that community: only its members can post there, and only text
// and photos (no videos).
export async function createPost(authorId: string, form: FormData): Promise<Created> {
  const text = String(form.get("text") ?? "").replace(/\r\n/g, "\n").trim();
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  const fail = (error: string, status: number): Created => ({ ok: false, error, status });

  if (!text && !files.length) return fail("Write something or add a photo", 400);
  if (text.length > POST_TEXT_MAX) return fail(`Posts can be up to ${POST_TEXT_MAX} characters`, 400);
  if (files.length > POST_IMAGES_MAX) return fail(`Add up to ${POST_IMAGES_MAX} photos`, 400);
  if (files.some((f) => f.type.startsWith("video/"))) return fail("Videos aren't supported yet", 415);
  if (files.some((f) => f.size > MAX_IMAGE_BYTES)) return fail("Each photo must be 8 MB or smaller", 413);

  await connectDB();
  let community: { _id: InstanceType<typeof Community>["_id"] } | null = null;
  const communityId = form.get("community");
  if (communityId) {
    community = await findCommunityById(String(communityId));
    if (!community) return fail("That community doesn't exist", 404);
    if (!(await isCommunityMember(community._id, authorId))) return fail("Join the community to post in it", 403);
    if (firstYouTubeVideo(text)) return fail("Communities take text and photos only, no videos", 415);
  }
  const today = await Post.countDocuments({ author: authorId, createdAt: { $gte: new Date(Date.now() - 86_400_000) } });
  if (today >= DAILY_POST_LIMIT) return fail("You've hit today's posting limit. Try again tomorrow.", 429);

  const images = [];
  for (const file of files) {
    const photo = await processPhoto(Buffer.from(await file.arrayBuffer()));
    if (!photo) return fail("Photos must be JPG, PNG, WebP, HEIC or GIF images", 415);
    try {
      const url = await uploadToR2(`feed/${authorId}/${randomUUID()}.webp`, photo.data, "image/webp");
      images.push({ url, width: photo.width, height: photo.height });
    } catch (err) {
      console.error("Feed photo upload failed:", err);
      return fail("Photo upload failed, please try again", 502);
    }
  }

  const topic = form.get("topic");
  // A topic picked by the author wins; otherwise one is worked out from what the post says.
  const filed = isTopic(topic) ? topic : classifyTopic(text);
  const post = await Post.create({ author: authorId, text, images, ...(filed ? { topic: filed } : {}), ...(community ? { community: community._id } : {}) });
  if (community) await Community.updateOne({ _id: community._id }, { $inc: { postCount: 1 } });
  return { ok: true, post };
}
