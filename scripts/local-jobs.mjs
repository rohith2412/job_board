// Reblet's background jobs, run on the Mac instead of as Vercel crons (which bill for every minute they run).
// macOS starts this every hour while the Mac is awake (scripts/install-local-jobs.mjs sets that up); each run does
// only what is due, so a run after the Mac was off catches up on everything at once:
//   - career pages: every company whose next check has come (2, 4 or 6 hours apart), then their queued jobs;
//   - new companies to monitor: every 6 hours;
//   - missing company logos: every 6 hours;
//   - company job feeds: once a day.
// Then it asks the site to refresh the pages it changed, and tells Google which job pages went up or came down
// (src/lib/google-indexing.ts; only once GOOGLE_INDEXING_KEY_FILE is set).
// It works on the live database, like the crons did. At the end it asks the site to refresh the pages it changed.
//
//   node scripts/local-jobs.mjs           a normal run
//   node scripts/local-jobs.mjs --demo    against the demo database (job_board_demo), refreshing nothing on the site
//   node scripts/local-jobs.mjs --force   everything now, whatever was done last
//   node scripts/local-jobs.mjs --no-feeds   skips the job feeds (they use Fantastic.jobs credits)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = new Set(process.argv.slice(2));
const demo = args.has("--demo");
const force = args.has("--force");
const feeds = !args.has("--no-feeds");
const SITE = process.env.SITE_URL || "https://www.reblet.com";
const HOUR = 3_600_000;
// The longest one run may take, so the next hour's run isn't held up for long.
const RUN_LIMIT = 50 * 60_000;

for (const line of readFileSync(`${root}/.env.local`, "utf8").split("\n")) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
}
if (demo) {
  const uri = new URL(process.env.MONGODB_URI);
  uri.pathname = "/job_board_demo";
  process.env.MONGODB_URI = uri.toString();
}

// When each job last ran, kept beside the logs (not in the database, so the demo and live runs don't mix).
const stateDir = `${root}/.local-jobs`;
const stateFile = `${stateDir}/${demo ? "demo-" : ""}state.json`;
mkdirSync(stateDir, { recursive: true });
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : {};
const dueAfter = (name, hours) => force || !state[name] || Date.now() - state[name] >= hours * HOUR - 5 * 60_000;
const done = (name) => {
  state[name] = Date.now();
  writeFileSync(stateFile, JSON.stringify(state, null, 2));
};

const log = (...a) => console.log(new Date().toISOString(), ...a);
const started = Date.now();
const timeLeft = () => RUN_LIMIT - (Date.now() - started);

// The site's own code, read as TypeScript, with its "@/..." imports.
const jiti = createJiti(import.meta.url, { alias: { "@": `${root}/src` } });
const { collectRefreshes } = await jiti.import(`${root}/src/lib/page-refresh.ts`);
const refreshes = collectRefreshes();
const { runDueChecks } = await jiti.import(`${root}/src/lib/career-pages/scheduler.ts`);
const { fillMissingLogos } = await jiti.import(`${root}/src/lib/career-pages/identity.ts`);
const { syncFeeds } = await jiti.import(`${root}/src/lib/job-review.ts`);
const { recordRun } = await jiti.import(`${root}/src/lib/career-pages/runs.ts`);
const { indexingKey, enqueue, sendWaiting } = await jiti.import(`${root}/src/lib/google-indexing.ts`);
const { SavedJob } = await jiti.import(`${root}/src/models/SavedJob.ts`);
const mongoose = (await import("mongoose")).default;

log(`start${demo ? " (demo database)" : ""}${force ? " (forced)" : ""}`);
const errors = [];
// What this run did, saved for the admin panel's record of runs.
const totals = { checked: 0, newJobs: 0, closedJobs: 0, published: 0, companiesAdded: 0, logosAdded: 0, feedJobsAdded: 0 };

// 1. Career pages, in rounds until nothing is due or the run's time is up. Finding new companies takes the first
// round's extra time, every hour while companies are waiting to be checked (the lists themselves are read once a day).
try {
  const discover = dueAfter("discover", 1);
  for (let round = 1; timeLeft() > 5 * 60_000; round++) {
    const r = await runDueChecks({
      budgetMs: Math.min(15 * 60_000, timeLeft() - 4 * 60_000),
      discoverMs: discover && round === 1 ? 10 * 60_000 : 0,
      publishGraceMs: 3 * 60_000,
    });
    log(`career pages round ${round}: checked ${r.checked}, new ${r.newJobs}, closed ${r.closedJobs}, published ${r.published}, still due ${r.stillDue}` + (r.discovered ? `, new companies ${r.discovered.added}` : ""));
    for (const e of r.errors) errors.push(`${e.company}: ${e.error}`);
    for (const k of ["checked", "newJobs", "closedJobs", "published"]) totals[k] += r[k];
    totals.companiesAdded += r.discovered?.added ?? 0;
    if (discover && round === 1) done("discover");
    // Stop when nothing is due, or when a round got nowhere (and didn't just add companies to check).
    if (!r.stillDue || (!r.checked && !r.discovered?.added)) break;
  }
  done("careerPages");
} catch (e) {
  errors.push(`career pages: ${e?.message ?? e}`);
}

// 2. Logos for companies that have none.
if (dueAfter("logos", 6) && timeLeft() > 3 * 60_000) {
  try {
    const r = await fillMissingLogos({ deadline: Date.now() + Math.min(5 * 60_000, timeLeft() - 2 * 60_000) });
    log(`logos: looked at ${r.looked}, added ${r.added}, waiting ${r.waiting}`);
    totals.logosAdded += r.added;
    done("logos");
  } catch (e) {
    errors.push(`logos: ${e?.message ?? e}`);
  }
}

// 3. Company job feeds (and Fantastic.jobs), once a day.
if (feeds && dueAfter("feeds", 24) && timeLeft() > 3 * 60_000) {
  try {
    const r = await syncFeeds();
    log(`feeds: ${JSON.stringify(r).slice(0, 300)}`);
    totals.feedJobsAdded += r.autoAdded ?? 0;
    done("feeds");
  } catch (e) {
    errors.push(`feeds: ${e?.message ?? e}`);
  }
}

// 4. Ask the site to refresh the pages that changed, in batches. What couldn't be sent (no internet, the site down)
// is kept and sent with the next run, so a closed job's page never stays up.
const leftover = state.unsentRefreshes ?? { paths: [], tags: [] };
const paths = [...new Set([...leftover.paths, ...refreshes.paths])];
const tags = [...new Set([...leftover.tags, ...refreshes.tags])];
const unsent = { paths: [], tags: [] };
if (demo) {
  log(`would refresh ${paths.length} pages and ${tags.length} tags on the site (demo: skipped)`);
} else if (paths.length || tags.length) {
  for (let i = 0; i < Math.max(paths.length, tags.length); i += 1000) {
    try {
      const res = await fetch(`${SITE}/api/cron/refresh-pages`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env.CRON_SECRET?.trim()}` },
        body: JSON.stringify({ paths: paths.slice(i, i + 1000), tags: tags.slice(i, i + 1000) }),
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`the site answered ${res.status}`);
    } catch (e) {
      errors.push(`refreshing pages: ${e?.message ?? e}`);
      unsent.paths.push(...paths.slice(i, i + 1000));
      unsent.tags.push(...tags.slice(i, i + 1000));
    }
  }
  log(`refreshed ${paths.length - unsent.paths.length} pages and ${tags.length - unsent.tags.length} tags on the site` + (unsent.paths.length + unsent.tags.length ? `; ${unsent.paths.length + unsent.tags.length} kept for the next run` : ""));
}
if (!demo) {
  state.unsentRefreshes = unsent;
  writeFileSync(stateFile, JSON.stringify(state, null, 2));
}

// 5. Tell Google about the job pages that went up (URL_UPDATED) or came down (URL_DELETED: a closed job's page is a
// 404). Up to Google's daily limit; the rest wait for later runs.
try {
  const key = indexingKey();
  const slugs = refreshes.paths.size ? [...refreshes.paths].flatMap((p) => (/^\/jobs\/[^/]+$/.test(p) && !/^\/jobs\/(in|roles|remote|internships|new-grad)$/.test(p) ? [p.slice(6)] : [])) : [];
  const live = new Set(slugs.length ? (await SavedJob.find({ slug: { $in: slugs }, featured: true }).select("slug").lean()).map((j) => j.slug) : []);
  const notices = slugs.map((slug) => ({ url: `https://www.reblet.com/jobs/${slug}`, type: live.has(slug) ? "URL_UPDATED" : "URL_DELETED" }));
  if (!key) {
    if (notices.length) log(`google: ${notices.length} job pages changed; not sent (GOOGLE_INDEXING_KEY_FILE isn't set)`);
  } else if (demo) {
    log(`google: would tell Google about ${notices.length} job pages (demo: skipped)`);
  } else {
    const r = await sendWaiting(enqueue(state.indexing, notices, new Date()), key);
    state.indexing = r.state;
    writeFileSync(stateFile, JSON.stringify(state, null, 2));
    log(`google: told Google about ${r.sent} job pages (${r.state.sentToday} today), ${r.state.queue.length} waiting` + (r.failed ? `, ${r.failed} refused` : ""));
    if (r.stoppedBy) (r.stoppedBy.startsWith("Google's daily") ? log : (m) => errors.push(m))(`google: ${r.stoppedBy}`);
  }
} catch (e) {
  errors.push(`google: ${e?.message ?? e}`);
}

for (const e of errors.slice(0, 30)) log("error:", e);
try {
  await recordRun({ source: "mac", startedAt: new Date(started), ...totals, problems: errors });
} catch (e) {
  log("couldn't save the run's record:", e?.message ?? e);
}
log(`done in ${Math.round((Date.now() - started) / 1000)}s`);
await mongoose.disconnect().catch(() => {});
process.exit(0);
