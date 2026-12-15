import { connectDB } from "@/lib/mongodb";
import { SavedJob } from "@/models/SavedJob";
import { TrackerEntry } from "@/models/TrackerEntry";
import { TrackerPrefs } from "@/models/TrackerPrefs";
import { isTrackerStatus, TRACKER_NOTE_MAX, type TrackerStatus } from "@/lib/tracker-status";

export type TrackerMark = { status: TrackerStatus; note: string };
export type TrackerMarkWithDate = TrackerMark & { appliedAt: string };

// Everything one person has marked, by job. A person marks at most a few hundred jobs, so this is read whole.
export async function getTrackerMarks(userId: string): Promise<Record<string, TrackerMarkWithDate>> {
  await connectDB();
  const rows = await TrackerEntry.find({ userId })
    .select("jobSlug status note appliedAt -_id")
    .lean<{ jobSlug: string; status: string; note: string; appliedAt?: Date }[]>();
  const marks: Record<string, TrackerMarkWithDate> = {};
  for (const r of rows) {
    marks[r.jobSlug] = {
      status: isTrackerStatus(r.status) ? r.status : "",
      note: r.note ?? "",
      appliedAt: r.appliedAt ? new Date(r.appliedAt).toISOString() : "",
    };
  }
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

export type TrackerPrefsView = { hidden: string[]; starred: string[] };

export async function getTrackerPrefs(userId: string): Promise<TrackerPrefsView> {
  await connectDB();
  const prefs = await TrackerPrefs.findOne({ userId }).select("hiddenCompanies starredCompanies -_id").lean<{ hiddenCompanies?: string[]; starredCompanies?: string[] }>();
  return { hidden: prefs?.hiddenCompanies ?? [], starred: prefs?.starredCompanies ?? [] };
}

const PREF_ACTIONS = ["hide", "unhide", "star", "unstar"] as const;
const PREFS_MAX = 500;

// Hides, unhides, stars or unstars companies. Hiding a company also unstars it, and starring unhides it.
export async function changeTrackerPrefs(userId: string, action: unknown, companies: unknown): Promise<TrackerPrefsView | null> {
  if (!PREF_ACTIONS.includes(action as (typeof PREF_ACTIONS)[number])) return null;
  if (!Array.isArray(companies) || companies.length === 0 || companies.length > 100) return null;
  if (!companies.every((c) => typeof c === "string" && c.length > 0 && c.length <= 200)) return null;
  const list = [...new Set(companies as string[])];
  const current = await getTrackerPrefs(userId);
  const add = (field: string) => ({ $addToSet: { [field]: { $each: list } } });
  const remove = (field: string) => ({ $pull: { [field]: { $in: list } } });
  let update: Record<string, unknown>;
  if (action === "hide") {
    if (current.hidden.length + list.length > PREFS_MAX) return null;
    update = { ...add("hiddenCompanies"), ...remove("starredCompanies") };
  } else if (action === "star") {
    if (current.starred.length + list.length > PREFS_MAX) return null;
    update = { ...add("starredCompanies"), ...remove("hiddenCompanies") };
  } else {
    update = remove(action === "unhide" ? "hiddenCompanies" : "starredCompanies");
  }
  await TrackerPrefs.updateOne({ userId }, update, { upsert: true });
  return getTrackerPrefs(userId);
}
