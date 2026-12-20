import { createHash } from "node:crypto";
import type { CareerPageType, FetchOutcome, IMonitoredCompany } from "@/models/MonitoredCompany";
import { isJobBoardSystem, type Detected } from "../detect";
import { politeFetch } from "../fetcher";
import { defaultDeps, type Deps } from "../http";
import { READERS, type Reader } from "./ats";
import { detectEmbedded } from "./embedded";
import { makeIo, ReadFailure, type Io } from "./io";
import { readJsonLd } from "./jsonld";
import { fingerprint, type ExtractedJob } from "./normalize";

export type Extraction = {
  outcome: FetchOutcome;
  error: string;
  statusCode?: number;
  finalUrl: string;
  retryAfterMs?: number;
  crawlDelaySec?: number | null;
  requests: number;
  bytes: number;
  durationMs: number;
  // How the jobs were read: from the job board's feed, or from structured data on the page.
  method: "ats_api" | "jsonld" | null;
  source: CareerPageType;
  token: string;
  // A job board found on the company's own page (remembered so later checks read the feed directly).
  detected: Detected | null;
  // Every open job, or null when the page hadn't changed since last time (nothing to compare).
  jobs: ExtractedJob[] | null;
  // False when the list may be cut short (very large boards): missing jobs then don't count as closed.
  complete: boolean;
  // The page's validators and a fingerprint of the job list, for the next check.
  etag: string;
  lastModified: string;
  contentHash: string;
  changed: boolean;
  // Fetches a job's description (and, on some boards, its places), for jobs about to be published.
  describe: (job: ExtractedJob) => Promise<Partial<ExtractedJob>>;
};

type CompanyInput = Pick<IMonitoredCompany, "careerPageUrl" | "careerPageType" | "atsToken" | "scrapingMethod" | "etag" | "lastModified" | "contentHash">;

function listHash(jobs: ExtractedJob[]) {
  return createHash("sha256").update(jobs.map((j) => `${j.externalId}:${fingerprint(j)}`).sort().join("\n")).digest("hex");
}

// Reads every open job a company lists. Job-board feeds come first (the most reliable source); a company's own page
// is read for schema.org job data, or for the job board it embeds. Pages that offer neither are "unsupported".
// sample: only the first page of a big board, to decide whether to add a company; not for checking one.
export async function extractJobs(company: CompanyInput, deps: Deps = defaultDeps, opts: { sample?: boolean } = {}): Promise<Extraction> {
  const started = Date.now();
  const io = makeIo(deps);
  const base = {
    error: "",
    finalUrl: company.careerPageUrl,
    method: null,
    source: company.careerPageType,
    token: company.atsToken,
    detected: null,
    jobs: null,
    complete: false,
    etag: company.etag ?? "",
    lastModified: company.lastModified ?? "",
    contentHash: company.contentHash ?? "",
    changed: false,
    describe: async () => ({}),
  };
  const done = (r: Partial<Extraction> & { outcome: FetchOutcome }): Extraction => ({
    ...base,
    ...r,
    requests: io.stats.requests,
    bytes: io.stats.bytes,
    durationMs: Date.now() - started,
  });

  async function viaFeed(type: CareerPageType, token: string, reader: Reader, extra: Partial<Extraction> = {}) {
    try {
      const { jobs, complete } = await reader.list(token, io, opts);
      const contentHash = listHash(jobs);
      return done({
        ...extra,
        outcome: "ok",
        method: "ats_api",
        source: type,
        token,
        jobs,
        complete,
        contentHash,
        changed: contentHash !== company.contentHash,
        statusCode: io.stats.last?.statusCode,
        describe: describer(reader, token, io),
      });
    } catch (err) {
      return failure(err, extra);
    }
  }

  function failure(err: unknown, extra: Partial<Extraction> = {}) {
    if (err instanceof ReadFailure) {
      return done({
        ...extra,
        outcome: err.outcome,
        error: err.message,
        statusCode: err.result?.statusCode,
        finalUrl: err.result?.finalUrl ?? base.finalUrl,
        retryAfterMs: err.result?.retryAfterMs,
        crawlDelaySec: err.result?.crawlDelaySec,
      });
    }
    return done({ ...extra, outcome: "parse_error", error: String((err as Error)?.message ?? err).slice(0, 300) });
  }

  if (company.scrapingMethod === "browser" || company.scrapingMethod === "html") {
    return done({ outcome: "unsupported", error: "Pages that need their own parser or a browser aren't read yet." });
  }

  const reader = READERS[company.careerPageType];
  if (reader && company.atsToken && company.scrapingMethod !== "jsonld") return viaFeed(company.careerPageType, company.atsToken, reader);

  // The company's own page: structured job data on it, or the job board it uses.
  const page = await politeFetch(
    company.careerPageUrl,
    { state: company, conditional: company.careerPageType === "jsonld" },
    deps
  );
  io.stats.requests += page.attempts || 1;
  io.stats.bytes += page.bytes;
  const fromPage = { finalUrl: page.finalUrl, statusCode: page.statusCode, crawlDelaySec: page.crawlDelaySec };
  if (page.outcome === "not_modified") return done({ ...fromPage, outcome: "not_modified", method: "jsonld", source: "jsonld", complete: true });
  if (page.outcome !== "ok" || page.body == null) return done({ ...fromPage, outcome: page.outcome, error: page.error, retryAfterMs: page.retryAfterMs });

  const pageState = { etag: page.etag, lastModified: page.lastModified };
  const posted = readJsonLd(page.body, page.finalUrl);
  if (posted.length && company.scrapingMethod !== "ats_api") {
    return done({
      ...fromPage,
      ...pageState,
      outcome: "ok",
      method: "jsonld",
      source: "jsonld",
      jobs: posted,
      complete: true,
      contentHash: page.contentHash,
      changed: page.changed,
    });
  }
  const embedded = detectEmbedded(page.body);
  const embeddedReader = embedded && isJobBoardSystem(embedded.type) ? READERS[embedded.type] : undefined;
  if (embedded && embeddedReader) return viaFeed(embedded.type, embedded.token, embeddedReader, { ...fromPage, detected: embedded });
  return done({
    ...fromPage,
    outcome: "unsupported",
    detected: embedded,
    error: embedded
      ? `The page uses ${embedded.type}, which publishes no feed we can read.`
      : "No job list found on the page: it has no structured job data and uses no job board we read.",
  });
}

function describer(reader: Reader, token: string, io: Io) {
  return async (job: ExtractedJob) => {
    if (!reader.describe) return {};
    try {
      return await reader.describe(job, token, io);
    } catch {
      return {};
    }
  };
}
