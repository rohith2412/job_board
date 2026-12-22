import { brotliCompressSync, brotliDecompressSync, constants } from "node:zlib";
import { cacheLife } from "next/cache";
import { after } from "next/server";
import { industryOf } from "../../scripts/industry.mjs";
import { cleanEmail, kindOf, type ContactKind } from "@/lib/career-pages/contacts";
import { getLogosFor } from "@/lib/data";
import { fieldOf, isInternship } from "@/lib/job-fields";
import { jobCountries } from "@/lib/job-location";
import { connectDB } from "@/lib/mongodb";
import { HiringInbox, type IHiringInbox } from "@/models/HiringInbox";
import { HiringList, type IHiringList } from "@/models/HiringList";
import { JobContact, type IJobContact } from "@/models/JobContact";
import { SavedJob } from "@/models/SavedJob";

export type InboxJob = { slug: string; title: string; field: string; countries: string[]; intern: boolean };
export type Inbox = { email: string; kind: ContactKind; company: string; logo: string; industry: string; jobs: InboxJob[] };

type Job = { slug: string; title: string; company: string; location?: string; experienceType?: string; createdAt?: Date };
const inboxJob = (j: Job): InboxJob => ({ slug: j.slug, title: j.title, field: fieldOf(j.title), countries: jobCountries(j.location), intern: isInternship(j.title, j.experienceType) });

// The addresses that job posts gave for applying, a recruiter's own among them. Each comes with the jobs whose posts
// gave it and nothing else, so it leaves the list when they close.
export function postInboxes(contacts: Pick<IJobContact, "slug" | "emails">[], jobs: Job[], listed: Set<string>): Omit<Inbox, "logo" | "industry">[] {
  const slugs = new Map<string, Set<string>>();
  for (const c of contacts)
    for (const e of c.emails) {
      const email = cleanEmail(e.email);
      if (email && !listed.has(email)) slugs.set(email, (slugs.get(email) ?? new Set()).add(c.slug));
    }
  return [...slugs].flatMap(([email, from]) => {
    const own = jobs.filter((j) => from.has(j.slug));
    return own.length ? [{ email, kind: kindOf(email), company: own[0].company, jobs: own.map(inboxJob) }] : [];
  });
}

const ORDER = ["hiring", "person", "general"];

// Every email people can write to for a job: companies' shared inboxes with all their open jobs, and the addresses in
// job posts with those jobs. Hiring inboxes first, general ones last, then whoever has most open. Slow (see HiringList).
async function makeList(): Promise<Inbox[]> {
  await connectDB();
  const [inboxes, contacts] = await Promise.all([
    HiringInbox.find({ kind: { $in: ["hiring", "general"] } }).select("-_id email kind company industry").lean<IHiringInbox[]>(),
    JobContact.find().select("-_id slug emails").lean<Pick<IJobContact, "slug" | "emails">[]>(),
  ]);
  const jobs = await SavedJob.find({ featured: true, $or: [{ company: { $in: [...new Set(inboxes.map((i) => i.company))] } }, { slug: { $in: contacts.map((c) => c.slug) } }] })
    .select("-_id slug title company location experienceType createdAt")
    .lean<Job[]>();
  jobs.sort((a, b) => Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0));
  const byCompany = Map.groupBy(jobs, (j) => j.company);
  const logos = await getLogosFor([...new Set([...inboxes.map((i) => i.company), ...jobs.map((j) => j.company)])].sort());
  const industries = new Map(inboxes.map((i) => [i.company, i.industry]));
  const industry = (company: string, titles: string[]) => {
    const known = industries.get(company) ?? industryOf({ name: company, titles }).industry;
    return known === "Not sure" ? "Other" : known;
  };
  return [
    ...inboxes.map((i) => ({ email: i.email, kind: i.kind, company: i.company, jobs: (byCompany.get(i.company) ?? []).map(inboxJob) })),
    ...postInboxes(contacts, jobs, new Set(inboxes.map((i) => i.email.toLowerCase()))),
  ]
    .map((i) => ({ ...i, logo: logos[i.company] ?? "", industry: industry(i.company, i.jobs.map((j) => j.title)) }))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.jobs.length - a.jobs.length || a.company.localeCompare(b.company));
}

// ---- Keeping it ready ----

// Goes up when what an Inbox holds changes, so a new version of the site doesn't read the old one's list.
const LIST = "v1";
const HOUR = 3_600_000;

export const pack = (list: Inbox[]) => brotliCompressSync(JSON.stringify(list), { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
export const unpack = (packed: Uint8Array): Inbox[] => JSON.parse(brotliDecompressSync(packed).toString());

async function makeAndSave(): Promise<Inbox[]> {
  const list = await makeList();
  await HiringList.updateOne({ _id: LIST }, { $set: { list: pack(list), madeAt: new Date() }, $unset: { claimedAt: 1 } }, { upsert: true });
  return list;
}

// The saved list, still packed. Shared by every running copy of the site, and looked at again every five minutes.
async function readSaved(): Promise<{ packed: string; madeAt: number } | null> {
  "use cache: remote";
  cacheLife({ stale: 300, revalidate: 300, expire: 86_400 });
  await connectDB();
  // Not lean: that would give the driver's own kind of bytes.
  const saved = (await HiringList.findById(LIST).select("list madeAt")) as IHiringList | null;
  return saved && { packed: Buffer.from(saved.list).toString("base64"), madeAt: saved.madeAt.getTime() };
}

// Once an hour, by one copy of the site, after its page has been sent.
async function refresh() {
  await connectDB();
  const now = Date.now();
  const mine = await HiringList.updateOne(
    { _id: LIST, madeAt: { $lt: new Date(now - HOUR) }, $or: [{ claimedAt: null }, { claimedAt: { $lt: new Date(now - 5 * 60_000) } }] },
    { $set: { claimedAt: new Date(now) } }
  );
  if (mine.modifiedCount) await makeAndSave();
}

let opened: { list: Inbox[]; madeAt: number } | null = null;

// The list, at most a little over an hour old while people are visiting. Nobody waits for a new one, except the very
// first visitor ever. Check emailsAccess (email-subscriptions.ts) before calling this, and send the browser only what
// it shows (inbox-filters.ts).
export async function getHiringInboxes(): Promise<Inbox[]> {
  const saved = await readSaved();
  if (!saved) return makeAndSave();
  if (Date.now() - saved.madeAt > HOUR) after(() => refresh().catch((err) => console.error("Hiring emails: couldn't make a new list:", err)));
  if (opened?.madeAt !== saved.madeAt) opened = { list: unpack(Buffer.from(saved.packed, "base64")), madeAt: saved.madeAt };
  return opened.list;
}
