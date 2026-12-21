// Finds company job boards in Common Crawl's public index of the web, in every country, and writes them to
// data/commoncrawl-boards.csv for discovery to read (src/lib/career-pages/discovery.ts). Run it now and then, by hand:
//   node scripts/find-boards-commoncrawl.mjs
// Only Common Crawl's index is asked (its API is meant for this, one request at a time); no job board is visited here.
// A board found here is read once later by discovery, like any other.

import { createJiti } from "jiti";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jiti = createJiti(import.meta.url, { alias: { "@": `${root}/src` } });
const { detectFromUrl, boardUrl } = await jiti.import(`${root}/src/lib/career-pages/detect.ts`);

const PATTERNS = [
  "boards.greenhouse.io/*",
  "job-boards.greenhouse.io/*",
  "job-boards.eu.greenhouse.io/*",
  "jobs.lever.co/*",
  "jobs.eu.lever.co/*",
  "jobs.ashbyhq.com/*",
  "apply.workable.com/*",
  "*.recruitee.com",
  "*.jobs.personio.de",
  "*.jobs.personio.com",
  "*.bamboohr.com",
];
// Systems discovery can read. SmartRecruiters asks bots not to read its job API; Workday boards sit behind a bot check.
const READABLE = new Set(["greenhouse", "lever", "ashby", "workable", "recruitee", "personio", "bamboohr"]);
const NOT_COMPANIES = new Set(["embed", "v1", "api", "js", "www", "app", "jobs", "careers", "static", "assets", "cdn", "help", "support"]);
const UA = "RebletBot/1.0 (+https://www.reblet.com/about)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The index is busy at times: a 5xx is tried again, waiting longer each time.
async function ask(url) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(120_000) });
      if (res.ok) return await res.text();
      if (res.status === 404) return "";
      if (res.status < 500 && res.status !== 429) throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      if (attempt === 6) throw err;
    }
    await sleep(10_000 * attempt);
  }
  throw new Error("the index kept failing");
}

const index = JSON.parse(await ask("https://index.commoncrawl.org/collinfo.json"))[0].id;
console.log(`index ${index}`);

// "hinge-health" → "Hinge Health": the board's own name isn't in the index, and a known name from another list wins.
const pretty = (token) =>
  decodeURIComponent(token)
    .replace(/[-_.]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

const boards = new Map();
for (const pattern of PATTERNS) {
  const base = `https://index.commoncrawl.org/${index}-index?url=${encodeURIComponent(pattern)}`;
  let pages = 0;
  try {
    pages = JSON.parse(await ask(`${base}&showNumPages=true`) || '{"pages":0}').pages ?? 0;
  } catch (err) {
    console.log(`${pattern}: skipped (${err.message})`);
    continue;
  }
  const before = boards.size;
  for (let page = 0; page < pages; page++) {
    await sleep(2_000);
    let text = "";
    try {
      text = await ask(`${base}&output=json&fl=url&page=${page}`);
    } catch (err) {
      console.log(`${pattern} page ${page}: skipped (${err.message})`);
      continue;
    }
    for (const line of text.split("\n")) {
      if (!line) continue;
      let url;
      try {
        url = JSON.parse(line).url;
      } catch {
        continue;
      }
      const d = detectFromUrl(url);
      if (!d.token || !READABLE.has(d.type) || NOT_COMPANIES.has(d.token.toLowerCase())) continue;
      const key = `${d.type}:${d.token.toLowerCase()}`;
      const address = boardUrl(d.type, d.token);
      if (address && !boards.has(key)) boards.set(key, { url: address, company: pretty(d.token) });
    }
  }
  console.log(`${pattern}: ${pages} pages, ${boards.size - before} new boards`);
}

const csv = (v) => `"${String(v).replace(/"/g, '""')}"`;
mkdirSync(path.join(root, "data"), { recursive: true });
const rows = [...boards.values()].sort((a, b) => a.url.localeCompare(b.url));
writeFileSync(path.join(root, "data/commoncrawl-boards.csv"), ["url,company", ...rows.map((b) => `${csv(b.url)},${csv(b.company)}`)].join("\n") + "\n");
console.log(`wrote ${rows.length} boards to data/commoncrawl-boards.csv`);
