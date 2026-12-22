// Looks for the shared hiring inbox (careers@, jobs@, hr@) a company publishes on its own website. A test, run by hand:
//   node scripts/find-hiring-emails.mjs [companies, 200] [file name]
// Reads the database (never writes to it) and saves a CSV in .local-jobs, which git ignores. Every address comes with
// the company's industry (industry.mjs).
//
// People's own addresses are never kept, not even in the file: Canada's privacy law (PIPEDA) doesn't allow collecting
// those with a program. Sites are read as the job bot reads them (robots.txt, one request a second, no way around a bot
// check), addresses a site hides from programs stay hidden, and pages that ask not to be collected from are skipped.

import { createJiti } from "jiti";
import { createHash } from "node:crypto";
import { resolveMx } from "node:dns/promises";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { homeWords, industryOf } from "./industry.mjs";

const EMAIL = /[a-z0-9][a-z0-9._%+-]*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,15}(?![a-z0-9-])/gi;

// A shared inbox is one whose every word is one of these; anything else could be a person's name and is dropped.
const HIRING_WORD =
  /^(?:jobs?|careers?|karriere|hr|hrteam|hiring|hiringteam|recruit(?:ing|ment|er|ers)?|talent|talentacquisition|talentteam|ta|bewerbung(?:en)?|apply|applications?|applicants?|candidates?|resumes?|cvs?|joinus|join|workwithus|workforus|workhere|personal(?:abteilung)?|rrhh|rh|emplois?|recrutement|vacatures?|vacancies|empleos?|trabalhe(?:conosco)?|internships?|humanresources|peopleops|peopleteam|people)$/;
const SIDE_WORD =
  /^(?:team|us|uk|eu|usa|ca|canada|india|in|de|fr|nl|es|it|au|apac|emea|latam|na|global|europe|asia|london|berlin|paris|nyc|toronto|the|our|with|for|work|corporate|corp|tech|engineering|sales|university|campus|early|new|info|contact|dept|department|acquisition|human|resources|inquiries|enquiries|ops|operations|and)$/;
const GENERAL = /^(?:info|hello|hi|contact|contactus|office|mail|team|enquiries|inquiries|general|kontakt|contacto|bonjour|hallo)$/;

export function inboxKind(name) {
  const words = name.toLowerCase().split(/[._+-]+/).filter(Boolean);
  if (words.length === 1 && GENERAL.test(words[0])) return "general";
  const hiring = words.some((w) => HIRING_WORD.test(w)) || /human[._-]?resources/.test(name);
  return hiring && words.every((w) => HIRING_WORD.test(w) || SIDE_WORD.test(w)) ? "hiring" : null;
}

const NOT_WELCOME =
  /harvest(?:ing|ed)?|scrap(?:e|ing) (?:of )?(?:e-?mail|address)|(?:automated|automatic) (?:collection|means)|e-?mail (?:address(?:es)? )?(?:may|must|shall) not be (?:used|collected)|not (?:be )?used for (?:marketing|advertising|solicitation)|(?:werbung|werbe\w*)[^.]{0,120}widerspr/i;
// What the words just around the address are about, when it isn't applying for a job.
const OTHER_MATTER = /accommodat|disabilit|accessib|privacy|personal data|datenschutz|gdpr|fraud|scam|phish|impersonat|unsolicited|suspicious|(?:staffing|recruit\w+) agenc/i;

const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
// The words on a page, with where its mail links point.
export function wordsOf(html) {
  return decode(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|template|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<a\b[^>]*href\s*=\s*["']mailto:([^"'?]+)[^>]*>/gi, (_, to) => ` ${to.replace(/%40/g, "@")} `)
      .replace(/<[^>]+>/g, " ")
      .replace(/[ \t\r\f]+/g, " ")
  );
}

// "stripe.com" and "stripe.co.uk" both give "stripe".
const SECOND = new Set(["co", "com", "org", "net", "ac", "gov", "edu"]);
export function siteName(host) {
  const p = host.toLowerCase().replace(/^www\./, "").split(".");
  if (p.length > 2 && SECOND.has(p.at(-2)) && p.at(-1).length === 2) return p.at(-3);
  return p.at(-2) ?? "";
}

// Shared inboxes on one page that belong to the company, plus how many addresses were left out and why (counts only).
export function inboxesOn(html, host) {
  const text = wordsOf(html);
  const out = { found: [], people: 0, elsewhere: 0, other: 0, asked: false };
  if (NOT_WELCOME.test(text)) return { ...out, asked: true };
  const seen = new Set();
  for (const m of text.matchAll(EMAIL)) {
    const email = m[0].toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);
    const [name, domain] = email.split("@");
    if (/\.(?:png|jpe?g|gif|webp|svg|css|js)$/.test(domain)) continue;
    if (siteName(domain) !== siteName(host)) { out.elsewhere++; continue; }
    const kind = inboxKind(name);
    if (!kind) { out.people++; continue; }
    if (OTHER_MATTER.test(text.slice(Math.max(0, m.index - 160), m.index + email.length + 80))) { out.other++; continue; }
    out.found.push({ email, kind });
  }
  return out;
}

const WORTH = [
  [/career|karriere|jobs?\b|join[-_ ]?us|join[-_ ]?our|work[-_ ]?(?:with|for|at)|hiring|vacanc|vacature|recrut|emploi|empleo|bewerb/i, 3],
  [/contact|kontakt|contacto|get[-_ ]in[-_ ]touch/i, 2],
  [/about|company|team\b|ueber|über|a-propos/i, 1],
];
const SKIP = /privacy|terms|legal|cookie|blog|news|press|login|sign|cart|product|\.(?:pdf|png|jpe?g|zip)$/i;

// The pages of the same site most likely to name an inbox: careers first, then contact, then about.
export function pagesWorthReading(html, base) {
  const site = siteName(new URL(base).hostname);
  const best = new Map();
  for (const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)[^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    let u;
    try { u = new URL(decode(m[1]), base); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || siteName(u.hostname) !== site || SKIP.test(u.pathname)) continue;
    u.hash = "";
    u.search = "";
    const words = m[2].replace(/<[^>]+>/g, " ").trim().slice(0, 60);
    const score = WORTH.find(([re]) => re.test(u.pathname) || re.test(words))?.[1];
    if (!score || u.href === base) continue;
    const depth = u.pathname.split("/").filter(Boolean).length;
    best.set(u.href, Math.max(best.get(u.href) ?? 0, score * 10 - depth));
  }
  const ranked = [...best].sort((a, b) => b[1] - a[1]);
  const pick = (lo, hi, n) => ranked.filter(([, s]) => s > lo && s <= hi).slice(0, n).map(([u]) => u);
  return [...new Set([...pick(20, 30, 2), ...pick(10, 20, 1), ...pick(-99, 10, 1)])];
}

async function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const want = Number(process.argv[2] ?? 200);
  const file = `${root}/.local-jobs/${path.basename(process.argv[3] ?? "hiring-inboxes-test.csv")}`;
  const jiti = createJiti(import.meta.url, { alias: { "@": `${root}/src` } });
  const { politeFetch } = await jiti.import(`${root}/src/lib/career-pages/fetcher.ts`);
  const { MongoClient } = createRequire(import.meta.url)("mongodb");
  const uri = readFileSync(`${root}/.env.local`, "utf8").match(/^MONGODB_URI=(.*)$/m)[1].replace(/^"|"$/g, "");
  const db = new MongoClient(uri, { readPreference: "secondaryPreferred" });
  await db.connect();
  const all = await db.db().collection("monitored_companies").find({ website: { $gt: "" }, syncedJobCount: { $gt: 0 }, status: "active" }, { projection: { name: 1, website: 1, syncedJobCount: 1 } }).toArray();
  const known = new Set((await db.db().collection("job_contacts").find({}, { projection: { "emails.email": 1 } }).toArray()).flatMap((r) => r.emails.map((e) => e.email.toLowerCase())));
  // The same scattered pick every time, so runs can be compared.
  const order = (c) => createHash("sha1").update(String(c._id)).digest("hex");
  const sample = all.map((c) => [order(c), c]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, want).map(([, c]) => c);
  const jobsOf = new Map(sample.map((c) => [c.name, { titles: [], posts: [] }]));
  for await (const j of db.db().collection("savedjobs").find({ company: { $in: [...jobsOf.keys()] }, featured: true }, { projection: { company: 1, title: 1, snippet: 1 } })) {
    const x = jobsOf.get(j.company);
    if (x.titles.length < 40) x.titles.push(j.title);
    if (x.posts.length < 3 && j.snippet) x.posts.push(j.snippet.slice(0, 2500));
  }
  await db.close();
  const rows = [], outcomes = {}, sum = { pages: 0, people: 0, elsewhere: 0, other: 0, asked: 0, noMail: 0 };
  const mx = new Map();
  const takesMail = (d) => {
    if (!mx.has(d)) mx.set(d, resolveMx(d).then((r) => r.some((x) => x.exchange && x.exchange !== "."), () => false));
    return mx.get(d);
  };

  async function read(c) {
    const get = (u) => politeFetch(u, { maxBytes: 3_000_000 });
    const home = await get(c.website);
    outcomes[home.outcome] = (outcomes[home.outcome] ?? 0) + 1;
    if (home.outcome !== "ok") return;
    const found = new Map();
    const look = (page, html) => {
      sum.pages++;
      const r = inboxesOn(html, new URL(c.website).hostname);
      for (const k of ["people", "elsewhere", "other"]) sum[k] += r[k];
      if (r.asked) sum.asked++;
      for (const f of r.found) if (!found.has(f.email)) found.set(f.email, { ...f, page });
    };
    look(home.finalUrl, home.body);
    for (const u of pagesWorthReading(home.body, home.finalUrl)) {
      const p = await get(u);
      if (p.outcome === "ok") look(p.finalUrl, p.body);
      else if (p.outcome === "blocked" || p.outcome === "rate_limited") break;
    }
    const { industry } = industryOf({ name: c.name, home: homeWords(home.body), ...jobsOf.get(c.name) });
    for (const f of found.values()) {
      if (await takesMail(f.email.split("@")[1])) rows.push({ ...f, industry, company: c.name, jobs: c.syncedJobCount, isNew: !known.has(f.email) });
      else sum.noMail++;
    }
  }

  const started = Date.now();
  const queue = [...sample];
  let done = 0;
  await Promise.all(
    Array.from({ length: 24 }, async () => {
      for (let c; (c = queue.shift()); ) {
        await read(c).catch((e) => { outcomes.error = (outcomes.error ?? 0) + 1; console.log(`${c.name}: ${e.message}`); });
        if (++done % 50 === 0) console.log(`${done} of ${sample.length}, ${Math.round((Date.now() - started) / 1000)}s`);
      }
    })
  );

  rows.sort((a, b) => b.kind.localeCompare(a.kind) || a.industry.localeCompare(b.industry) || a.company.localeCompare(b.company));
  // A cell starting with = + - @ would run as a formula in a spreadsheet.
  const cell = (v) => { let s = String(v ?? "").replace(/\s+/g, " ").trim(); if (/^[=+\-@]/.test(s)) s = `'${s}`; return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = [["Email", "Type", "Industry", "Company", "Open jobs", "New to us", "Found on"], ...rows.map((r) => [r.email, r.kind === "hiring" ? "Hiring inbox" : "General inbox", r.industry, r.company, r.jobs, r.isNew ? "yes" : "no", r.page])];
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `\ufeff${lines.map((l) => l.map(cell).join(",")).join("\n")}\n`, { mode: 0o600 });
  const companies = (k) => new Set(rows.filter((r) => r.kind === k).map((r) => r.company)).size;
  console.log({ withWebsite: all.length, tried: sample.length, outcomes, seconds: Math.round((Date.now() - started) / 1000), ...sum });
  const byIndustry = {};
  for (const x of rows) (byIndustry[x.industry] ??= { hiring: 0, general: 0 })[x.kind]++;
  console.table(byIndustry);
  console.log({ hiring: rows.filter((r) => r.kind === "hiring").length, hiringCompanies: companies("hiring"), general: rows.filter((r) => r.kind === "general").length, generalCompanies: companies("general"), newHiring: rows.filter((r) => r.kind === "hiring" && r.isNew).length });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
