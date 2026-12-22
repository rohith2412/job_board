import { cacheLife } from "next/cache";
import { getCompanyLogos } from "@/lib/data";
import { fieldOf, isInternship } from "@/lib/job-fields";
import { jobCountries } from "@/lib/job-location";
import { connectDB } from "@/lib/mongodb";
import { HiringInbox, type IHiringInbox } from "@/models/HiringInbox";
import { SavedJob } from "@/models/SavedJob";

export type InboxJob = { slug: string; title: string; field: string; countries: string[]; intern: boolean };
export type Inbox = { email: string; kind: "hiring" | "general"; company: string; logo: string; industry: string; jobs: InboxJob[] };

// Every shared inbox with its company's industry and open jobs, newest first: hiring inboxes first, then whoever has
// most open. Check emailsAccess (email-subscriptions.ts) before calling this, and send the browser only what it shows (inbox-filters.ts).
export async function getHiringInboxes(): Promise<Inbox[]> {
  "use cache";
  cacheLife("hours");
  await connectDB();
  const inboxes = await HiringInbox.find({ kind: { $in: ["hiring", "general"] } }).select("-_id email kind company industry").lean<IHiringInbox[]>();
  const [jobs, logos] = await Promise.all([
    SavedJob.find({ company: { $in: [...new Set(inboxes.map((i) => i.company))] }, featured: true })
      .select("-_id slug title company location experienceType createdAt")
      .lean<{ slug: string; title: string; company: string; location?: string; experienceType?: string; createdAt?: Date }[]>(),
    getCompanyLogos(),
  ]);
  const byCompany = new Map<string, InboxJob[]>();
  for (const j of jobs.sort((a, b) => Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0))) {
    const list = byCompany.get(j.company) ?? [];
    list.push({ slug: j.slug, title: j.title, field: fieldOf(j.title), countries: jobCountries(j.location), intern: isInternship(j.title, j.experienceType) });
    byCompany.set(j.company, list);
  }
  return inboxes
    .map((i) => ({ email: i.email, kind: i.kind, company: i.company, logo: logos[i.company] ?? "", industry: i.industry, jobs: byCompany.get(i.company) ?? [] }))
    .sort((a, b) => Number(a.kind === "general") - Number(b.kind === "general") || b.jobs.length - a.jobs.length || a.company.localeCompare(b.company));
}
