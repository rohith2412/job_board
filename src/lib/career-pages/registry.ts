import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { FEED_SOURCES } from "@/lib/job-feed-sources";
import { ScrapeLog } from "@/models/ScrapeLog";
import { TrackedJob } from "@/models/TrackedJob";
import { MonitoredCompany, PRIORITIES, type CareerPageType, type CompanyStatus, type IMonitoredCompany, type Priority } from "@/models/MonitoredCompany";
import { csvToCompanies } from "./csv";
import { detectFromUrl } from "./detect";
import { domainOf, normalizeUrl } from "./urls";

// How often each company's career page is read. Every company at least every 6 hours, so a new job reaches Reblet
// about 3 hours after it goes up; a page that hasn't changed costs one small request.
export const FREQUENCY_HOURS: Record<Priority, number> = { high: 2, medium: 4, standard: 6 };
// One import at a time stays well inside a request's time and memory.
export const MAX_IMPORT_ROWS = 5000;

export type CompanyInput = { name?: unknown; website?: unknown; careerPageUrl?: unknown; priority?: unknown; notes?: unknown };

export type ValidCompany = {
  name: string;
  website: string;
  domain: string;
  careerPageUrl: string;
  careerPageType: CareerPageType;
  atsToken: string;
  priority: Priority;
  frequencyHours: number;
  notes: string;
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// "high", "medium", "standard" (or "low"), or how often in hours: 6, 12, 24 (also "6h"). Blank means standard.
export function parsePriority(input: unknown): Priority | null {
  const v = str(input).toLowerCase();
  if (!v) return "standard";
  if ((PRIORITIES as readonly string[]).includes(v)) return v as Priority;
  if (v === "low" || v === "normal" || v === "daily") return "standard";
  const hours = Number(v.replace(/\s*(h|hr|hrs|hours?)$/, ""));
  if (hours === 6) return "high";
  if (hours === 12) return "medium";
  if (hours === 24) return "standard";
  return null;
}

const BOARD_URL: Partial<Record<CareerPageType, (token: string) => string>> = {
  greenhouse: (t) => `https://boards.greenhouse.io/${t}`,
  lever: (t) => `https://jobs.lever.co/${t}`,
  ashby: (t) => `https://jobs.ashbyhq.com/${t}`,
};

const csvField = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

// The companies the daily early-career feeds read, as an import file. Those feeds keep only early-career roles;
// monitored here, the same boards give every US and Canada role (anything already on Reblet is skipped by its
// link). SmartRecruiters is left out: its robots.txt asks bots not to read its job API.
export function feedCompaniesCsv() {
  const rows = FEED_SOURCES.filter((s) => BOARD_URL[s.ats]).map((s) => [s.company, BOARD_URL[s.ats]!(s.token), s.domain ? `https://${s.domain}` : ""].map(csvField).join(","));
  return ["name,career_page_url,website", ...rows].join("\n");
}

// Checks and tidies one company as an admin typed it or a CSV row gave it.
export function validateCompany(input: CompanyInput): { ok: true; value: ValidCompany } | { ok: false; error: string } {
  const name = str(input.name).replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Company name is missing." };
  if (name.length > 120) return { ok: false, error: "Company name is longer than 120 characters." };
  const rawCareer = str(input.careerPageUrl);
  if (!rawCareer) return { ok: false, error: "Career page address is missing." };
  const careerPageUrl = normalizeUrl(rawCareer);
  if (!careerPageUrl || careerPageUrl.length > 500) return { ok: false, error: `"${rawCareer.slice(0, 80)}" isn't a public web address.` };
  const rawWebsite = str(input.website);
  const website = rawWebsite ? normalizeUrl(rawWebsite) : "";
  if (website === null) return { ok: false, error: `Website "${rawWebsite.slice(0, 80)}" isn't a public web address.` };
  const priority = parsePriority(input.priority);
  if (!priority) return { ok: false, error: `Priority "${str(input.priority).slice(0, 20)}" should be high, medium or standard (or 6, 12 or 24 hours).` };
  const detected = detectFromUrl(careerPageUrl);
  return {
    ok: true,
    value: {
      name,
      website,
      // The company's own domain: its website when given, else the career page's (unless that's a job-board host).
      domain: website ? domainOf(website) : detected.type === "unknown" ? domainOf(careerPageUrl) : "",
      careerPageUrl,
      careerPageType: detected.type,
      atsToken: detected.token,
      priority,
      frequencyHours: FREQUENCY_HOURS[priority],
      notes: str(input.notes).slice(0, 1000),
    },
  };
}

type CompanyDoc = IMonitoredCompany & { _id: Types.ObjectId };

export type PublicCompany = {
  id: string;
  name: string;
  website: string;
  domain: string;
  careerPageUrl: string;
  careerPageType: CareerPageType;
  atsToken: string;
  scrapingMethod: string;
  priority: Priority;
  frequencyHours: number;
  status: CompanyStatus;
  consecutiveFailures: number;
  lastCheckedAt: string | null;
  lastSuccessfulCheckAt: string | null;
  nextCheckAt: string | null;
  source: string;
  notes: string;
  lastOutcome: string | null;
  lastStatusCode: number | null;
  lastError: string;
  lastJobCount: number;
  lastRegionJobCount: number;
  createdAt: string;
};

const iso = (d?: Date | null) => (d ? new Date(d).toISOString() : null);

export function toPublicCompany(c: CompanyDoc): PublicCompany {
  return {
    id: String(c._id),
    name: c.name,
    website: c.website ?? "",
    domain: c.domain ?? "",
    careerPageUrl: c.careerPageUrl,
    careerPageType: c.careerPageType,
    atsToken: c.atsToken ?? "",
    scrapingMethod: c.scrapingMethod,
    priority: c.priority,
    frequencyHours: c.frequencyHours,
    status: c.status,
    consecutiveFailures: c.consecutiveFailures ?? 0,
    lastCheckedAt: iso(c.lastCheckedAt),
    lastSuccessfulCheckAt: iso(c.lastSuccessfulCheckAt),
    nextCheckAt: iso(c.nextCheckAt),
    source: c.source,
    notes: c.notes ?? "",
    lastOutcome: c.lastOutcome ?? null,
    lastStatusCode: c.lastStatusCode ?? null,
    lastError: c.lastError ?? "",
    lastJobCount: c.lastJobCount ?? 0,
    lastRegionJobCount: c.lastRegionJobCount ?? 0,
    createdAt: iso(c.createdAt) ?? "",
  };
}

// Why a company can't be added: the same page, or the same job board under another address, is already there.
async function findClash(value: ValidCompany, exceptId?: string) {
  const or: Record<string, unknown>[] = [{ careerPageUrl: value.careerPageUrl }];
  if (value.atsToken) or.push({ careerPageType: value.careerPageType, atsToken: value.atsToken });
  const clash = (await MonitoredCompany.findOne({ $or: or, ...(exceptId ? { _id: { $ne: exceptId } } : {}) })
    .select("name")
    .lean()) as { name: string } | null;
  return clash ? `${clash.name} already uses this career page.` : null;
}

export async function addCompany(input: CompanyInput): Promise<{ company: PublicCompany } | { error: string; status: number }> {
  const checked = validateCompany(input);
  if (!checked.ok) return { error: checked.error, status: 400 };
  const value = checked.value;
  await connectDB();
  const clash = await findClash(value);
  if (clash) return { error: clash, status: 409 };
  try {
    const doc = await MonitoredCompany.create({ ...value, source: "manual", nextCheckAt: new Date() });
    return { company: toPublicCompany(doc.toObject() as CompanyDoc) };
  } catch (err) {
    // Two admins adding the same page at once: the unique index catches the second.
    if ((err as { code?: number }).code === 11000) return { error: "This career page is already monitored.", status: 409 };
    throw err;
  }
}

export type ImportResult = {
  total: number;
  added: number;
  // Rows that will be (or were) added, as the preview shows them.
  accepted: { row: number; name: string; careerPageUrl: string; careerPageType: CareerPageType; priority: Priority }[];
  skipped: { row: number; name: string; reason: string }[];
  dryRun: boolean;
  error?: string;
};

// Adds the companies in a CSV. With dryRun it only reports what would happen. Rows that are invalid, repeat an
// earlier row, are already monitored or are read by the daily feeds are skipped with a reason; nothing that's
// already in the registry is changed, so importing the same file twice adds nothing the second time.
export async function importCompanies(csv: string, { dryRun }: { dryRun: boolean }): Promise<ImportResult> {
  const parsed = csvToCompanies(csv);
  const empty: ImportResult = { total: 0, added: 0, accepted: [], skipped: [], dryRun };
  if (parsed.error) return { ...empty, error: parsed.error };
  if (parsed.companies.length > MAX_IMPORT_ROWS) {
    return { ...empty, total: parsed.companies.length, error: `The file has ${parsed.companies.length} companies; import at most ${MAX_IMPORT_ROWS} at a time.` };
  }
  const skipped: ImportResult["skipped"] = [];
  const valid: (ValidCompany & { row: number })[] = [];
  const seenUrls = new Set<string>();
  const seenBoards = new Set<string>();
  for (const r of parsed.companies) {
    const checked = validateCompany(r);
    if (!checked.ok) {
      skipped.push({ row: r.row, name: r.name, reason: checked.error });
      continue;
    }
    const v = checked.value;
    const board = v.atsToken ? `${v.careerPageType}:${v.atsToken.toLowerCase()}` : "";
    if (seenUrls.has(v.careerPageUrl) || (board && seenBoards.has(board))) {
      skipped.push({ row: r.row, name: v.name, reason: "Same career page as an earlier row." });
      continue;
    }
    seenUrls.add(v.careerPageUrl);
    if (board) seenBoards.add(board);
    valid.push({ ...v, row: r.row });
  }

  await connectDB();
  const existing = valid.length
    ? ((await MonitoredCompany.find({
        $or: [
          { careerPageUrl: { $in: valid.map((v) => v.careerPageUrl) } },
          ...(valid.some((v) => v.atsToken) ? [{ atsToken: { $in: valid.filter((v) => v.atsToken).map((v) => v.atsToken) } }] : []),
        ],
      })
        .select("name careerPageUrl careerPageType atsToken")
        .lean()) as unknown as { name: string; careerPageUrl: string; careerPageType: string; atsToken: string }[])
    : [];
  const byUrl = new Map(existing.map((e) => [e.careerPageUrl, e.name]));
  const byBoard = new Map(existing.filter((e) => e.atsToken).map((e) => [`${e.careerPageType}:${e.atsToken.toLowerCase()}`, e.name]));
  const fresh = valid.filter((v) => {
    const owner = byUrl.get(v.careerPageUrl) ?? (v.atsToken ? byBoard.get(`${v.careerPageType}:${v.atsToken.toLowerCase()}`) : undefined);
    if (owner) skipped.push({ row: v.row, name: v.name, reason: `Already monitored (${owner}).` });
    return !owner;
  });

  let added = 0;
  if (!dryRun && fresh.length) {
    const now = new Date();
    const res = await MonitoredCompany.bulkWrite(
      fresh.map((v) => {
        const doc: Partial<typeof v> = { ...v };
        delete doc.row;
        return { updateOne: { filter: { careerPageUrl: v.careerPageUrl }, update: { $setOnInsert: { ...doc, source: "csv", nextCheckAt: now } }, upsert: true } };
      }),
      { ordered: false }
    );
    added = res.upsertedCount;
  }
  skipped.sort((a, b) => a.row - b.row);
  return {
    total: parsed.companies.length,
    added,
    accepted: fresh.map((v) => ({ row: v.row, name: v.name, careerPageUrl: v.careerPageUrl, careerPageType: v.careerPageType, priority: v.priority })),
    skipped,
    dryRun,
  };
}

export const PAGE_SIZE = 50;

export async function listCompanies(opts: { q?: string; status?: string; page?: number }) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (opts.status && ["active", "paused", "failed"].includes(opts.status)) filter.status = opts.status;
  const q = (opts.q ?? "").trim().slice(0, 80);
  if (q) {
    const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: re }, { domain: re }, { careerPageUrl: re }];
  }
  const page = Math.max(0, Math.floor(opts.page ?? 0));
  const [docs, matching, byStatus, byType] = await Promise.all([
    MonitoredCompany.find(filter).sort({ name: 1, _id: 1 }).skip(page * PAGE_SIZE).limit(PAGE_SIZE).lean(),
    MonitoredCompany.countDocuments(filter),
    MonitoredCompany.aggregate<{ _id: CompanyStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    MonitoredCompany.aggregate<{ _id: CareerPageType; n: number }>([{ $group: { _id: "$careerPageType", n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
  ]);
  const counts = { total: 0, active: 0, paused: 0, failed: 0 };
  for (const s of byStatus) {
    counts[s._id] = s.n;
    counts.total += s.n;
  }
  return {
    companies: (docs as unknown as CompanyDoc[]).map(toPublicCompany),
    matching,
    page,
    pageSize: PAGE_SIZE,
    counts,
    types: byType.map((t) => ({ type: t._id, count: t.n })),
  };
}

export type CompanyPatch = CompanyInput & { status?: unknown };

// Edits a company. A new career page address is detected again and checked at the next run, and pausing or
// resuming sets when it's next due. A failed company that's edited or resumed starts over as active.
export async function updateCompany(id: string, patch: CompanyPatch): Promise<{ company: PublicCompany } | { error: string; status: number }> {
  if (!isValidObjectId(id)) return { error: "No such company.", status: 404 };
  await connectDB();
  const current = (await MonitoredCompany.findById(id).lean()) as CompanyDoc | null;
  if (!current) return { error: "No such company.", status: 404 };
  const checked = validateCompany({
    name: patch.name ?? current.name,
    website: patch.website ?? current.website,
    careerPageUrl: patch.careerPageUrl ?? current.careerPageUrl,
    priority: patch.priority ?? current.priority,
    notes: patch.notes ?? current.notes,
  });
  if (!checked.ok) return { error: checked.error, status: 400 };
  const value = checked.value;
  const set: Record<string, unknown> = { ...value };
  const pageChanged = value.careerPageUrl !== current.careerPageUrl;
  if (pageChanged) {
    const clash = await findClash(value, id);
    if (clash) return { error: clash, status: 409 };
    // A different page: forget what was learned about the old one.
    Object.assign(set, {
      scrapingMethod: "auto",
      consecutiveFailures: 0,
      nextCheckAt: new Date(),
      etag: "",
      lastModified: "",
      contentHash: "",
      ...(current.status === "failed" ? { status: "active" } : {}),
    });
  } else {
    // Keep what a check learned about the page (it may know more than the address says).
    delete set.careerPageType;
    delete set.atsToken;
  }
  if (patch.status !== undefined) {
    if (patch.status !== "active" && patch.status !== "paused") return { error: "Status can be set to active or paused.", status: 400 };
    set.status = patch.status;
    if (patch.status === "active" && current.status !== "active") Object.assign(set, { consecutiveFailures: 0, nextCheckAt: new Date() });
  }
  try {
    const doc = (await MonitoredCompany.findByIdAndUpdate(id, { $set: set }, { returnDocument: "after" }).lean()) as CompanyDoc | null;
    return doc ? { company: toPublicCompany(doc) } : { error: "No such company.", status: 404 };
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { error: "Another company already uses this career page.", status: 409 };
    throw err;
  }
}

export async function removeCompany(id: string) {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const removed = (await MonitoredCompany.deleteOne({ _id: id })).deletedCount === 1;
  // Its check log and job tracking go with it. Jobs it already put on Reblet stay there.
  if (removed) await Promise.all([ScrapeLog.deleteMany({ company: id }), TrackedJob.deleteMany({ company: id })]);
  return removed;
}
