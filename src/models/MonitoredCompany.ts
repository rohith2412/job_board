import mongoose, { Schema, models } from "mongoose";

// The job-board systems a career page can run on (their public job feeds are read directly), plus pages read from
// structured data or their own HTML. "unknown" until detected; "unsupported" when no reliable way to read it exists.
export const CAREER_PAGE_TYPES = [
  "unknown",
  "greenhouse",
  "lever",
  "ashby",
  "smartrecruiters",
  "workday",
  "workable",
  "recruitee",
  "teamtailor",
  "personio",
  "bamboohr",
  "jobvite",
  // A company's own career site, read through its job sitemap and the job data on each page.
  "sitemap",
  "jsonld",
  "html",
  "unsupported",
] as const;
export type CareerPageType = (typeof CAREER_PAGE_TYPES)[number];

export const SCRAPING_METHODS = ["auto", "ats_api", "jsonld", "html", "browser"] as const;
export type ScrapingMethod = (typeof SCRAPING_METHODS)[number];

export const COMPANY_STATUSES = ["active", "paused", "failed"] as const;
export type CompanyStatus = (typeof COMPANY_STATUSES)[number];

export const PRIORITIES = ["high", "medium", "standard"] as const;
export type Priority = (typeof PRIORITIES)[number];

// What the last check of a career page came to. "ok" and "not_modified" are successes; the rest are failures,
// each retried on its own schedule (see lib/career-pages/policy.ts).
export const FETCH_OUTCOMES = [
  "ok",
  "not_modified",
  "blocked",
  "rate_limited",
  "robots_disallowed",
  "robots_unavailable",
  "not_found",
  "client_error",
  "server_error",
  "timeout",
  "network_error",
  "unsafe_target",
  "too_large",
  "not_html",
  "too_many_redirects",
  // The page or feed came back but its jobs couldn't be read: not in the expected shape, or no job list on it.
  "parse_error",
  "unsupported",
] as const;
export type FetchOutcome = (typeof FETCH_OUTCOMES)[number];

// A company whose official career page is checked for new roles. The registry is the only place career page
// addresses live; the checker reads them from here.
export interface IMonitoredCompany {
  name: string;
  website: string;
  // The site's host without "www.", used to spot the same company added twice.
  domain: string;
  careerPageUrl: string;
  careerPageType: CareerPageType;
  // The company's id on its job-board system (e.g. "stripe" for boards.greenhouse.io/stripe), once known.
  atsToken: string;
  scrapingMethod: ScrapingMethod;
  priority: Priority;
  // How often it's checked: 6 hours for high priority, 12 for medium, 24 for standard.
  frequencyHours: number;
  lastCheckedAt?: Date;
  nextCheckAt: Date;
  lastSuccessfulCheckAt?: Date;
  status: CompanyStatus;
  consecutiveFailures: number;
  // Added by an admin, from a CSV, or found automatically (lib/career-pages/discovery.ts).
  source: "manual" | "csv" | "discovered";
  notes: string;
  // The last check's result, and what the next check sends so an unchanged page isn't downloaded again.
  lastOutcome?: FetchOutcome;
  lastStatusCode?: number;
  lastError: string;
  etag: string;
  lastModified: string;
  // A fingerprint of the page's content (never the content itself).
  contentHash: string;
  // Open jobs found on the last successful read, and how many of them are in the US or Canada.
  lastJobCount: number;
  // Jobs in the last complete read that looked right; a read far smaller than this closes nothing.
  syncedJobCount?: number;
  lastRegionJobCount: number;
  // When its jobs were first recorded: jobs already listed then aren't news, so only recent ones are published.
  jobsSyncedAt?: Date;
  // Held by the scheduler run checking it, so overlapping runs never check it twice.
  leaseUntil?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MonitoredCompanySchema = new Schema<IMonitoredCompany>(
  {
    name: { type: String, required: true, trim: true },
    website: { type: String, default: "" },
    domain: { type: String, default: "" },
    careerPageUrl: { type: String, required: true, unique: true },
    careerPageType: { type: String, enum: CAREER_PAGE_TYPES, default: "unknown" },
    atsToken: { type: String, default: "" },
    scrapingMethod: { type: String, enum: SCRAPING_METHODS, default: "auto" },
    priority: { type: String, enum: PRIORITIES, default: "standard" },
    frequencyHours: { type: Number, default: 6 },
    lastCheckedAt: { type: Date },
    nextCheckAt: { type: Date, default: Date.now },
    lastSuccessfulCheckAt: { type: Date },
    status: { type: String, enum: COMPANY_STATUSES, default: "active" },
    consecutiveFailures: { type: Number, default: 0 },
    source: { type: String, enum: ["manual", "csv", "discovered"], default: "manual" },
    notes: { type: String, default: "" },
    lastOutcome: { type: String, enum: FETCH_OUTCOMES },
    lastStatusCode: { type: Number },
    lastError: { type: String, default: "" },
    etag: { type: String, default: "" },
    lastModified: { type: String, default: "" },
    contentHash: { type: String, default: "" },
    lastJobCount: { type: Number, default: 0 },
    syncedJobCount: { type: Number },
    lastRegionJobCount: { type: Number, default: 0 },
    jobsSyncedAt: { type: Date },
    leaseUntil: { type: Date },
  },
  { timestamps: true, collection: "monitored_companies" }
);

// The checker picks up active companies that are due; the admin list searches by name and filters by status.
MonitoredCompanySchema.index({ status: 1, nextCheckAt: 1 });
MonitoredCompanySchema.index({ domain: 1 });
MonitoredCompanySchema.index({ name: 1 });

export const MonitoredCompany =
  models.MonitoredCompany || mongoose.model<IMonitoredCompany>("MonitoredCompany", MonitoredCompanySchema);
