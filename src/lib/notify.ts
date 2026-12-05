import type { Types } from "mongoose";
import { Notification, type NotificationType } from "@/models/Notification";

type Ref = Types.ObjectId | string;
type Event = { user: Ref; actor: Ref; type: NotificationType; post?: Ref; comment?: Ref };

function key(e: Event) {
  return { user: e.user, actor: e.actor, type: e.type, ...(e.post ? { post: e.post } : {}), ...(e.comment ? { comment: e.comment } : {}) };
}

// Records a notification for someone else's action (never for your own). Likes and follows don't pile up:
// liking twice, or unliking and liking again, leaves one notification.
export async function notify(e: Event) {
  if (String(e.user) === String(e.actor)) return;
  if (e.type === "like_post" || e.type === "like_comment" || e.type === "follow") {
    await Notification.updateOne(key(e), { $setOnInsert: { ...key(e), read: false } }, { upsert: true });
    return;
  }
  await Notification.create({ ...key(e), read: false });
}

// Removes the notification when the action is undone (unlike, unfollow).
export async function unnotify(e: Event) {
  await Notification.deleteOne(key(e));
}
