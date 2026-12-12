import { connectDB } from "@/lib/mongodb";
import { createPost } from "@/lib/create-post";
import { ScheduledPost } from "@/models/ScheduledPost";

// Publishes every scheduled Team post whose time has come. Each becomes a normal post created now, so its
// time on the feed is the time it really went out.
export async function publishDuePosts(now = new Date()) {
  await connectDB();
  const due = (await ScheduledPost.find({ status: "scheduled", publishAt: { $lte: now } })
    .sort({ publishAt: 1 })
    .limit(50)
    .lean()) as unknown as { _id: unknown; author: unknown; text: string }[];

  let posted = 0;
  let failed = 0;
  for (const item of due) {
    // Claim it first, so two runs at once can't post it twice.
    const claimed = await ScheduledPost.updateOne({ _id: item._id, status: "scheduled" }, { $set: { status: "posted" } });
    if (!claimed.modifiedCount) continue;
    const form = new FormData();
    form.set("text", item.text);
    const created = await createPost(String(item.author), form).catch((err: unknown) => ({
      ok: false as const,
      error: err instanceof Error ? err.message : "Couldn't post",
      status: 500,
    }));
    if (created.ok) {
      await ScheduledPost.updateOne({ _id: item._id }, { $set: { postId: created.post._id } });
      posted++;
    } else {
      await ScheduledPost.updateOne({ _id: item._id }, { $set: { status: "failed", error: created.error } });
      failed++;
    }
  }
  return { due: due.length, posted, failed };
}
