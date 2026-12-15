import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";
import { TrackerEntry } from "@/models/TrackerEntry";
import { isTrackerStatus, TRACKER_NOTE_MAX, type TrackerStatus } from "@/lib/tracker-status";

export type TrackerMark = { status: TrackerStatus; note: string };

// Everything one person has marked, by job. A person marks at most a few hundred jobs, so this is read whole.
export async function getTrackerMarks(userId: string): Promise<Record<string, TrackerMark>> {
  await connectDB();
  const rows = await TrackerEntry.find({ userId }).select("jobSlug status note -_id").lean<{ jobSlug: string; status: string; note: string }[]>();
  const marks: Record<string, TrackerMark> = {};
  for (const r of rows) marks[r.jobSlug] = { status: isTrackerStatus(r.status) ? r.status : "", note: r.note ?? "" };
  return marks;
}

export type TrackerChange = { status?: unknown; note?: unknown };

// Sets a job's status and/or note for one person. Returns null when the change isn't valid or the job doesn't exist.
export async function saveTrackerMark(userId: string, slug: string, change: TrackerChange): Promise<TrackerMark | null> {
  if (!slug || typeof slug !== "string") return null;
  if (change.status !== undefined && !isTrackerStatus(change.status)) return null;
  if (change.note !== undefined && typeof change.note !== "string") return null;
  if (change.status === undefined && change.note === undefined) return null;

  await connectDB();
  const job = await SavedJob.findOne({ slug }).select("title company").lean<{ title: string; company: string }>();
  if (!job) return null;

  const now = new Date();
  const set: Record<string, unknown> = { updatedAt: now, title: job.title, company: job.company };
  if (change.status !== undefined) set.status = change.status;
  if (change.note !== undefined) set.note = (change.note as string).slice(0, TRACKER_NOTE_MAX);
  const existing = await TrackerEntry.findOne({ userId, jobSlug: slug }).select("appliedAt").lean<{ appliedAt?: Date }>();
  // The first time a job gets any status counts as the day they applied.
  if (change.status && !existing?.appliedAt) set.appliedAt = now;

  const saved = await TrackerEntry.findOneAndUpdate({ userId, jobSlug: slug }, { $set: set }, { upsert: true, returnDocument: "after" })
    .select("status note")
    .lean<{ status: string; note: string }>();
  return { status: isTrackerStatus(saved?.status) ? saved!.status as TrackerStatus : "", note: saved?.note ?? "" };
}
