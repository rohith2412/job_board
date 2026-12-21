import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { DiscoveredBoard, type IDiscoveredBoard } from "@/models/DiscoveredBoard";
import { JobCandidate } from "@/models/JobCandidate";
import { MonitoredCompany, type CareerPageType } from "@/models/MonitoredCompany";
import { SavedJob } from "@/models/SavedJob";
import { boardUrl, detectFromUrl } from "./detect";
import { extractJobs } from "./extract";
import { READERS } from "./extract/ats";
import { isJobUrl } from "./extract/sitemap";
import { makeIo } from "./extract/io";
import { hasPlace } from "./extract/normalize";
import { defaultDeps, type Deps } from "./http";
import { parseCsv } from "./csv";
import { validateCompany } from "./registry";

// Finds companies to monitor without anyone importing them. Public job lists on GitHub, a public directory of company
// job boards, and the job links Reblet already has name thousands of company job boards, in every country; each new one
// is read once, and the company is added when it has any job open. There is no limit on how many.

// listings: SimplifyJobs' listings.json format. markdown: a README whose table rows name a company and link its jobs.
// directory: LastRound AI's ATS company directory (CC BY 4.0, credited on the About page), one board per row.
// file: a list in this repo (url,company), such as the boards scripts/find-boards-commoncrawl.mjs found in Common
// Crawl's index. Read on the Mac only; where the file isn't, it's left out. Last, so a name from another list wins.
export const DISCOVERY_SOURCES = [
  { name: "SimplifyJobs new grad", format: "listings", url: "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json" },
  { name: "SimplifyJobs internships", format: "listings", url: "https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json" },
  { name: "vanshb03 internships", format: "listings", url: "https://raw.githubusercontent.com/vanshb03/Summer2027-Internships/dev/.github/scripts/listings.json" },
  { name: "vanshb03 new grad", format: "listings", url: "https://raw.githubusercontent.com/vanshb03/New-Grad-2027/dev/.github/scripts/listings.json" },
  { name: "Canadian Tech Internships", format: "markdown", url: "https://raw.githubusercontent.com/negarprh/Canadian-Tech-Internships-2027/main/README.md" },
  { name: "speedyapply SWE", format: "markdown", url: "https://raw.githubusercontent.com/speedyapply/2026-SWE-College-Jobs/main/README.md" },
  { name: "speedyapply AI", format: "markdown", url: "https://raw.githubusercontent.com/speedyapply/2026-AI-College-Jobs/main/README.md" },
  { name: "zshah101 internships", format: "markdown", url: "https://raw.githubusercontent.com/zshah101/Automated-List-Of-Summer-2027-and-Fall-2026-Tech-Internships/main/README.md" },
  { name: "LastRound AI ATS directory", format: "directory", url: "https://datahub.io/lastroundai-hiring-data/lastroundai-hiring-data/_r/-/ats-directory/lastroundai-ats-company-directory-2026-08.csv" },
  { name: "Common Crawl boards", format: "file", url: "data/commoncrawl-boards.csv" },
] as const;
// No cap on how many companies are monitored: every qualifying board found is added.
export const DISCOVERY_TARGET = Number.POSITIVE_INFINITY;
// A company is added when its board has at least this many jobs open, in any country.
export const MIN_REGION_JOBS = 1;
// Boards that didn't qualify are read again after this long.
const RECHECK_DAYS = 30;
const DAY = 86_400_000;

// ---- Settings ----

const SETTINGS_ID = "career-pages-discovery";
type DiscoverySettings = { _id: string; enabled?: boolean; refreshedAt?: Date; sourcesRead?: string; updatedAt?: Date };

// Which lists the last refresh read: a list added since is read on the next run instead of the next day. A refresh
// where a list failed is tried again after a few hours rather than a day. (v2: the directory failed on its first read;
// v3: career sites are found in the lists' links.)
const SOURCES_KEY = ["v3", ...DISCOVERY_SOURCES.map((s) => s.url).sort()].join(" ");
const PARTIAL = " (partly)";
const RETRY_PARTIAL_MS = 6 * 3_600_000;
function settings() {
  return mongoose.connection.collection<DiscoverySettings>("settings");
}

export async function getDiscovery() {
  await connectDB();
  const doc = await settings().findOne({ _id: SETTINGS_ID });
  return { enabled: doc?.enabled ?? true, refreshedAt: doc?.refreshedAt ?? null, target: DISCOVERY_TARGET };
}

export async function setDiscovery(enabled: boolean) {
  await connectDB();
  await settings().updateOne({ _id: SETTINGS_ID }, { $set: { enabled, updatedAt: new Date() } }, { upsert: true });
  return getDiscovery();
}

// ---- Finding boards ----

export type FoundBoard = { key: string; type: CareerPageType; token: string; name: string; source: string; regionHits: number };

// Boards in a list of job links: keeps the systems we can read, the company name seen most, and how many of the
// links point at each (boards named most are read first).
// Sites that aren't one company's own career site, or that ask not to be read this way: job boards and search sites,
// Workday (behind one bot check for every company), and hiring platforms whose pages are drawn by scripts.
const NOT_CAREER_SITES = /(^|\.)(linkedin|indeed|glassdoor|ziprecruiter|simplify|handshake|wellfound|angel|builtin|dice|monster|google|github|lever|greenhouse|ashbyhq|myworkdayjobs|myworkdaysite|workday|oraclecloud|eightfold|taleo|successfactors|smartrecruiters|ycombinator|notion|forms|bit|tinyurl)\.[a-z.]+$/i;

// A link to a job page on a company's own site: its site can be read through its sitemap.
function careerSite(url: string) {
  try {
    const host = new URL(url).host.toLowerCase();
    return isJobUrl(url) && !NOT_CAREER_SITES.test(host) ? { type: "sitemap" as const, token: host } : null;
  } catch {
    return null;
  }
}

export function boardsFromLinks(links: { url: string; company: string; locations?: string[] }[], source: string): FoundBoard[] {
  const found = new Map<string, FoundBoard & { names: Map<string, number> }>();
  for (const link of links) {
    if (!link.url || !link.company) continue;
    const known = detectFromUrl(link.url);
    const d = known.token ? known : careerSite(link.url) ?? known;
    // SmartRecruiters' robots.txt asks bots not to read its job API.
    if (!d.token || !READERS[d.type] || d.type === "smartrecruiters") continue;
    // Greenhouse's own embed and API paths aren't companies.
    if (d.type === "greenhouse" && ["embed", "v1", "api", "js"].includes(d.token.toLowerCase())) continue;
    const key = `${d.type}:${d.token.toLowerCase()}`;
    const entry = found.get(key) ?? { key, type: d.type, token: d.token, name: "", source, regionHits: 0, names: new Map() };
    entry.names.set(link.company.trim(), (entry.names.get(link.company.trim()) ?? 0) + 1);
    entry.regionHits++;
    found.set(key, entry);
  }
  return [...found.values()]
    // A career site that lists name three or more companies for is a hiring platform shared by many (each with its
    // own jobs on one host), not one company's site.
    .filter((b) => b.type !== "sitemap" || new Set([...b.names.keys()].map((n) => n.toLowerCase().replace(/[^a-z0-9]/g, ""))).size < 3)
    .map(({ names, ...b }) => ({ ...b, name: [...names.entries()].sort((a, z) => z[1] - a[1])[0][0].slice(0, 120) }));
}

type Listing = { company_name?: string; url?: string; locations?: string[] };
type Link = { url: string; company: string; locations?: string[] };

// A README's table rows: the first cell names the company ("↳" means the one above), every link in the row is a job.
export function linksFromMarkdown(text: string): Link[] {
  const links: Link[] = [];
  let company = "";
  for (const line of text.split("\n")) {
    if (!line.trimStart().startsWith("|")) continue;
    const first = line.split("|")[1] ?? "";
    const name = first.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}\s&.,'()+-]/gu, "").replace(/\s+/g, " ").trim();
    if (name && !/^[-: ]+$/.test(name) && !/^↳/.test(name) && !/^company$/i.test(name)) company = name;
    for (const url of line.match(/https?:\/\/[^\s)"<>|]+/g) ?? []) if (company && !/shields\.io|simplify\.jobs\/[a-z]/i.test(url)) links.push({ url, company });
  }
  return links;
}

const DIRECTORY_URLS: Record<string, (slug: string) => string> = {
  greenhouse: (s) => `https://boards.greenhouse.io/${s}`,
  lever: (s) => `https://jobs.lever.co/${s}`,
  ashby: (s) => `https://jobs.ashbyhq.com/${s}`,
};

// The directory's rows: ats_vendor, company_name, board_slug, last_crawled.
export function linksFromDirectory(text: string): Link[] {
  const [head, ...rows] = parseCsv(text);
  const col = (n: string) => head?.indexOf(n) ?? -1;
  const [v, c, s] = [col("ats_vendor"), col("company_name"), col("board_slug")];
  if (v < 0 || c < 0 || s < 0) throw new Error("not the directory's columns");
  return rows.flatMap((r) => {
    const url = DIRECTORY_URLS[r[v]?.trim().toLowerCase()]?.(encodeURIComponent(r[s]?.trim() ?? ""));
    return url && r[s]?.trim() && r[c]?.trim() ? [{ url, company: r[c].trim() }] : [];
  });
}

// Reads the public lists and Reblet's own job links (at most once a day) and records boards not seen before.
export async function refreshCandidates(deps: Deps = defaultDeps, now = new Date()) {
  await connectDB();
  const { refreshedAt } = await getDiscovery();
  const sourcesRead = (await settings().findOne({ _id: SETTINGS_ID }))?.sourcesRead;
  const since = refreshedAt ? now.getTime() - refreshedAt.getTime() : Infinity;
  if ((since < DAY && sourcesRead === SOURCES_KEY) || (since < RETRY_PARTIAL_MS && sourcesRead === SOURCES_KEY + PARTIAL)) return { skipped: true, found: 0, added: 0, errors: [] as string[] };
  const io = makeIo(deps);
  const boards: FoundBoard[] = [];
  const errors: string[] = [];
  for (const src of DISCOVERY_SOURCES) {
    try {
      let links: Link[];
      if (src.format === "file") {
        const file = path.join(/*turbopackIgnore: true*/ process.cwd(), src.url);
        if (!existsSync(file)) continue;
        const [, ...rows] = parseCsv(readFileSync(file, "utf8"));
        links = rows.filter((r) => r[0] && r[1]).map((r) => ({ url: r[0], company: r[1] }));
      } else if (src.format === "listings") {
        const list = await io.json<Listing[]>(src.url, { maxBytes: 40_000_000 });
        if (!Array.isArray(list)) throw new Error("not a list");
        links = list.map((l) => ({ url: l.url ?? "", company: l.company_name ?? "", locations: l.locations }));
      } else {
        const text = await io.text(src.url, { maxBytes: 10_000_000 });
        links = src.format === "markdown" ? linksFromMarkdown(text) : linksFromDirectory(text);
      }
      boards.push(...boardsFromLinks(links, src.name));
    } catch (err) {
      errors.push(`${src.name}: ${(err as Error).message}`.slice(0, 200));
    }
  }
  // Links Reblet already has: roles from Fantastic.jobs and the company feeds, and jobs on the board.
  const [candidates, saved] = await Promise.all([
    JobCandidate.find({}).sort({ _id: -1 }).limit(20_000).select("applyUrl company location").lean() as unknown as Promise<{ applyUrl: string; company: string; location: string }[]>,
    // Newest by _id (always indexed): sorting all jobs by createdAt ran out of database memory once there were 16K+.
    SavedJob.find({}).sort({ _id: -1 }).limit(20_000).select("applyUrl link company location").lean() as unknown as Promise<{ applyUrl?: string; link: string; company: string; location: string }[]>,
  ]);
  boards.push(
    ...boardsFromLinks(
      [
        ...candidates.map((c) => ({ url: c.applyUrl, company: c.company, locations: [c.location] })),
        ...saved.map((j) => ({ url: j.applyUrl || j.link, company: j.company, locations: [j.location] })),
      ],
      "Reblet job links"
    )
  );
  let added = 0;
  for (let i = 0; i < boards.length; i += 1000) {
    const res = await DiscoveredBoard.bulkWrite(
      boards.slice(i, i + 1000).map((b) => ({
        updateOne: {
          filter: { key: b.key },
          update: { $setOnInsert: { key: b.key, type: b.type, token: b.token, name: b.name, source: b.source, status: "candidate", foundAt: now }, $max: { regionHits: b.regionHits } },
          upsert: true,
        },
      })),
      { ordered: false }
    );
    added += res.upsertedCount;
  }
  // Only a successful read counts as the day's refresh, so a failed one is tried again next hour.
  if (!errors.length || boards.length) await settings().updateOne({ _id: SETTINGS_ID }, { $set: { refreshedAt: now, sourcesRead: SOURCES_KEY + (errors.length ? PARTIAL : "") } }, { upsert: true });
  return { skipped: false, found: boards.length, added, errors };
}

// ---- Checking and adding ----

export type VerifyReport = { checked: number; added: number; names: string[]; tooFew: number; unreadable: number; exists: number; deferred: number; activeCompanies: number };

// Answers that mean "not now" rather than "no": the board waits a day before it's tried again (so the few that always
// say it can't hold up the rest), and after a few of them its system is left alone for the rest of the run.
const NOT_NOW = new Set(["rate_limited", "blocked", "robots_unavailable", "timeout", "network_error", "server_error"]);
const RETRY_AFTER_MS = DAY;
const NOT_NOW_PER_TYPE = 3;
// Every company's Workday board sits behind one bot check, so one refusal speaks for all of them: no other Workday
// board is tried until the refused one may be.
const SHARED_LIMIT_TYPE = "workday";

async function claimNext(now: Date, skipTypes: Set<string>) {
  const recheckBefore = new Date(now.getTime() - RECHECK_DAYS * DAY);
  return (await DiscoveredBoard.findOneAndUpdate(
    {
      ...(skipTypes.size ? { type: { $nin: [...skipTypes] } } : {}),
      $or: [
        { status: "candidate", $or: [{ retryAfter: { $exists: false } }, { retryAfter: null }, { retryAfter: { $lte: now } }] },
        { status: { $in: ["too_few", "unreadable"] }, checkedAt: { $lt: recheckBefore } },
        // A check that crashed an hour ago.
        { status: "checking", checkedAt: { $lt: new Date(now.getTime() - 3_600_000) } },
      ],
    },
    { $set: { status: "checking", checkedAt: now } },
    { sort: { regionHits: -1, foundAt: 1 }, returnDocument: "after" }
  ).lean()) as unknown as (IDiscoveredBoard & { _id: mongoose.Types.ObjectId }) | null;
}

// Reads waiting boards until the time budget is spent, adding every company with a job open.
export async function verifyCandidates(opts: { budgetMs: number; concurrency?: number; deps?: Deps; now?: Date }): Promise<VerifyReport> {
  await connectDB();
  const deps = opts.deps ?? defaultDeps;
  const started = Date.now();
  const report: VerifyReport = { checked: 0, added: 0, names: [], tooFew: 0, unreadable: 0, exists: 0, deferred: 0, activeCompanies: 0 };
  report.activeCompanies = await MonitoredCompany.countDocuments({ status: "active" });

  const skipTypes = new Set<string>();
  const notNow = new Map<string, number>();
  if (await DiscoveredBoard.exists({ type: SHARED_LIMIT_TYPE, status: "candidate", retryAfter: { $gt: opts.now ?? new Date() } })) skipTypes.add(SHARED_LIMIT_TYPE);
  async function worker() {
    while (Date.now() - started < opts.budgetMs && report.activeCompanies < DISCOVERY_TARGET) {
      const board = await claimNext(opts.now ?? new Date(), skipTypes);
      if (!board) return;
      report.checked++;
      const settle = (set: Record<string, unknown>) => DiscoveredBoard.updateOne({ _id: board._id }, { $set: set });
      const url = boardUrl(board.type as CareerPageType, board.token);
      const checked = url ? validateCompany({ name: board.name, careerPageUrl: url }) : null;
      if (!checked?.ok) {
        await settle({ status: "unreadable", note: checked ? checked.error : "No board address for this system." });
        report.unreadable++;
        continue;
      }
      // A career site is read through its sitemap, whatever the address looks like.
      const v = board.type === "sitemap" ? { ...checked.value, careerPageType: "sitemap" as const, atsToken: board.token } : checked.value;
      const nameRe = new RegExp(`^${v.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
      const already = (await MonitoredCompany.findOne({
        $or: [{ careerPageUrl: v.careerPageUrl }, { careerPageType: v.careerPageType, atsToken: v.atsToken }, { name: nameRe }],
      })
        .select("_id")
        .lean()) as { _id: mongoose.Types.ObjectId } | null;
      if (already) {
        await settle({ status: "exists", company: already._id });
        report.exists++;
        continue;
      }
      // A first page is enough to see jobs here: Workday boards are read 20 jobs a request, a request every 2 seconds.
      const x = await extractJobs({ ...v, scrapingMethod: "auto", etag: "", lastModified: "", contentHash: "" }, deps, { sample: true });
      if (NOT_NOW.has(x.outcome)) {
        const times = (notNow.get(board.type) ?? 0) + 1;
        notNow.set(board.type, times);
        if (times >= NOT_NOW_PER_TYPE || board.type === SHARED_LIMIT_TYPE) skipTypes.add(board.type);
        await settle({ status: "candidate", note: `Not now: ${x.outcome}`, retryAfter: new Date((opts.now ?? new Date()).getTime() + RETRY_AFTER_MS) });
        report.deferred++;
        continue;
      }
      if (x.outcome !== "ok" || !x.jobs) {
        await settle({ status: "unreadable", note: x.error || x.outcome });
        report.unreadable++;
        continue;
      }
      const ours = x.jobs.filter(hasPlace).length;
      if (ours < MIN_REGION_JOBS) {
        await settle({ status: "too_few", regionJobs: ours, note: `${ours} jobs open` });
        report.tooFew++;
        continue;
      }
      try {
        const doc = await MonitoredCompany.create({ ...v, source: "discovered", nextCheckAt: new Date(), notes: `Found in ${board.source}.` });
        await settle({ status: "added", regionJobs: ours, addedAt: new Date(), company: doc._id, note: "" });
        report.added++;
        report.activeCompanies++;
        report.names.push(v.name);
      } catch (err) {
        if ((err as { code?: number })?.code === 11000) {
          await settle({ status: "exists" });
          report.exists++;
        } else {
          await settle({ status: "candidate" });
          throw err;
        }
      }
    }
  }
  await Promise.all(Array.from({ length: opts.concurrency ?? 4 }, worker));
  return report;
}

// One discovery step, for the hourly run: refresh the lists once a day, then check boards with the time given.
export async function discover(opts: { budgetMs: number; deps?: Deps }) {
  const { enabled } = await getDiscovery();
  if (!enabled) return { enabled, refresh: null, verify: null };
  const started = Date.now();
  const refresh = await refreshCandidates(opts.deps);
  const verify = await verifyCandidates({ budgetMs: Math.max(0, opts.budgetMs - (Date.now() - started)), deps: opts.deps });
  return { enabled, refresh, verify };
}

export async function discoveryStats(now = new Date()) {
  await connectDB();
  const [settingsDoc, byStatus, added24h, discovered] = await Promise.all([
    getDiscovery(),
    DiscoveredBoard.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    DiscoveredBoard.countDocuments({ addedAt: { $gte: new Date(now.getTime() - DAY) } }),
    MonitoredCompany.countDocuments({ source: "discovered" }),
  ]);
  const by = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
  return {
    enabled: settingsDoc.enabled,
    // null: no limit on how many companies are added.
    target: Number.isFinite(settingsDoc.target) ? settingsDoc.target : null,
    refreshedAt: settingsDoc.refreshedAt ? settingsDoc.refreshedAt.toISOString() : null,
    boardsFound: byStatus.reduce((a, s) => a + s.n, 0),
    waiting: (by.candidate ?? 0) + (by.checking ?? 0),
    added24h,
    companiesFound: discovered,
    tooFew: by.too_few ?? 0,
    unreadable: by.unreadable ?? 0,
  };
}
