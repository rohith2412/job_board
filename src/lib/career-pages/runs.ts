import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { JobRun, type IJobRun } from "@/models/JobRun";
import { SavedJob } from "@/models/SavedJob";

export type JobRunRecord = Omit<IJobRun, "startedAt"> & { id: string; startedAt: string };

const MAX_LISTED = 300;

// Saves a record of a run. The jobs it posted are read back from the database (every published job added since the
// run began), so jobs from career pages and from the job feeds are both listed.
export async function recordRun(run: Omit<IJobRun, "posted" | "postedCount" | "durationMs">): Promise<void> {
  await connectDB();
  const since = mongoose.Types.ObjectId.createFromTime(Math.floor(run.startedAt.getTime() / 1000));
  const query = { _id: { $gte: since }, featured: true };
  const [postedCount, posted] = await Promise.all([
    SavedJob.countDocuments(query),
    SavedJob.find(query).sort({ _id: -1 }).limit(MAX_LISTED).select("slug title company -_id").lean() as unknown as Promise<IJobRun["posted"]>,
  ]);
  await JobRun.create({
    ...run,
    durationMs: Date.now() - run.startedAt.getTime(),
    posted: posted.map((j) => ({ slug: j.slug, title: j.title, company: j.company })),
    postedCount,
    problems: run.problems.slice(0, 30).map((p) => p.slice(0, 300)),
  });
}

// The newest runs, for the admin panel.
export async function recentRuns(limit = 30): Promise<JobRunRecord[]> {
  await connectDB();
  const rows = (await JobRun.find({}).sort({ startedAt: -1 }).limit(limit).lean()) as unknown as (IJobRun & { _id: unknown })[];
  return rows.map(({ _id, startedAt, ...r }) => ({ ...r, id: String(_id), startedAt: new Date(startedAt).toISOString() }));
}
