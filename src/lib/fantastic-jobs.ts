// Fantastic.jobs: early-career software roles from thousands of company career sites, pulled once a day.
// Every job the API returns uses a credit, even one it returned before (the free trial has 500 jobs and 100
// requests in all), so each run asks only for the last 24 hours, caps how many come back, and never runs
// twice within a day.
import mongoose from "mongoose";
import type { FeedJob } from "@/lib/job-feeds";
import { FEED_SOURCES } from "@/lib/job-feed-sources";

const API = "https://data.fantastic.jobs/v1/active-ats";
const LAST_RUN_ID = "fantastic-jobs-last-run";
const MIN_GAP_MS = 20 * 3_600_000;

type FantasticJob = {
  id: number;
  title: string;
  organization: string;
  url: string;
  date_posted?: string;
  locations_normalized?: string[];
  location_type?: string | null;
  description_text?: string;
  domain_derived?: string | null;
  org_linkedin_website?: string | null;
  organization_logo?: string | null;
  ai_salary_currency?: string | null;
  ai_salary_value?: number | null;
  ai_salary_min_value?: number | null;
  ai_salary_max_value?: number | null;
  ai_salary_unit_text?: string | null;
};

export type FantasticRun = { ran: boolean; reason?: string; jobs: FeedJob[]; jobsRemaining?: number; requestsRemaining?: number };

const UNITS: Record<string, string> = { HOUR: "per hour", DAY: "per day", WEEK: "per week", MONTH: "per month", YEAR: "per year" };
const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: n < 1000 ? 2 : 0, minimumFractionDigits: 0 }).format(n);

function salary(j: FantasticJob) {
  const cur = j.ai_salary_currency || "USD";
  const unit = j.ai_salary_unit_text ? UNITS[j.ai_salary_unit_text] ?? "" : "";
  try {
    if (j.ai_salary_min_value && j.ai_salary_max_value && j.ai_salary_max_value !== j.ai_salary_min_value) {
      return `${money(j.ai_salary_min_value, cur)}–${money(j.ai_salary_max_value, cur)} ${unit}`.trim();
    }
    const one = j.ai_salary_value || j.ai_salary_min_value || j.ai_salary_max_value;
    return one ? `${money(one, cur)} ${unit}`.trim() : "";
  } catch {
    return "";
  }
}

function domainOf(j: FantasticJob) {
  const raw = j.domain_derived || j.org_linkedin_website || "";
  return raw.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
}

function settings() {
  return mongoose.connection.collection<{ _id: string; at: Date }>("settings");
}

// Titles must name an early-career level and a software role, matching isEarlyCareerTech so credits aren't spent on
// roles we'd drop (Postgres-style search: & and, | or, ! not, <-> next to, :* prefix; no spaces allowed).
const LEVEL =
  "(intern:*|coop|co<->op|new<->grad:*|university<->grad:*|early<->career|entry<->level|junior|jr|campus|student|apprentice:*)";
const TECH =
  "(software|developer|swe|sde|programmer|programming|data<->engineer:*|data<->scien:*|analytics<->engineer|machine<->learning|ml|ai|artificial<->intelligence|deep<->learning|backend|back<->end|frontend|front<->end|fullstack|full<->stack|devops|sre|site<->reliability|platform|infrastructure|security|firmware|embedded|mobile|ios|android|cloud|quant:*)";
const NOT =
  "!senior&!sr&!staff&!principal&!manager&!director&!lead&!sales&!marketing&!recruit:*&!accounting&!finance&!legal&!support";

// New early-career software roles in the US and Canada. Needs FANTASTIC_JOBS_API_KEY. The daily run asks for the
// last 24 hours, at most FANTASTIC_JOBS_PER_RUN (25) jobs; a backfill asks for the last 7 days, at most `limit`.
export async function fetchFantasticJobs(opts: { backfill?: number } = {}): Promise<FantasticRun> {
  const key = process.env.FANTASTIC_JOBS_API_KEY?.trim();
  if (!key) return { ran: false, reason: "No FANTASTIC_JOBS_API_KEY", jobs: [] };
  const last = await settings().findOne({ _id: LAST_RUN_ID });
  if (!opts.backfill && last && Date.now() - last.at.getTime() < MIN_GAP_MS) return { ran: false, reason: "Already ran in the last 20 hours", jobs: [] };

  const perRun = opts.backfill ? Math.min(500, Math.max(1, opts.backfill)) : Math.max(1, Math.min(200, Number(process.env.FANTASTIC_JOBS_PER_RUN) || 25));
  const params = new URLSearchParams({
    time_frame: opts.backfill ? "7d" : "24h",
    limit: String(perRun),
    location: '"United States" OR Canada',
    title_advanced: `${LEVEL}&${TECH}&${NOT}`,
    organization_agency: "exclude",
    // Companies whose own job board we already read every day.
    exclude_domain: FEED_SOURCES.map((s) => s.domain).join(","),
    description_format: "text",
  });
  // Mark the run before calling, so a failure or a double click can't spend credits twice.
  await settings().updateOne({ _id: LAST_RUN_ID }, { $set: { at: new Date() } }, { upsert: true });

  let res: Response;
  try {
    res = await fetch(`${API}?${params}`, { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
  } catch (err) {
    return { ran: true, reason: `Request failed: ${err instanceof Error ? err.message : String(err)}`, jobs: [] };
  }
  const left = (h: string) => (res.headers.get(h) ? Number(res.headers.get(h)) : undefined);
  const quota = { jobsRemaining: left("x-api-jobs-remaining"), requestsRemaining: left("x-api-requests-remaining") };
  if (!res.ok) return { ran: true, reason: `HTTP ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`, jobs: [], ...quota };

  const rows = (await res.json().catch(() => [])) as FantasticJob[];
  const jobs: FeedJob[] = (Array.isArray(rows) ? rows : [])
    .filter((j) => j?.id && j.title && j.organization && j.url)
    .map((j) => {
      const places = j.locations_normalized?.length ? j.locations_normalized : [];
      return {
        key: `fantastic:${j.id}`,
        ats: "fantastic" as const,
        // The company's domain, used for its logo when the role is approved.
        token: domainOf(j),
        company: j.organization,
        title: j.title,
        location: [...places, ...(j.location_type === "TELECOMMUTE" ? ["Remote"] : [])].join("; "),
        applyUrl: j.url,
        description: j.description_text ?? "",
        salary: salary(j),
        postedAt: j.date_posted ?? null,
        logo: j.organization_logo ?? "",
      };
    });
  return { ran: true, jobs, ...quota };
}
