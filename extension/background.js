// Follows the tabs that Apply on Reblet opens, keeps the list of applications, and sends them on "Apply to all".
const DETAILS = "details.html";
const LIST = "apply.html";

async function openPage(page) {
  const url = chrome.runtime.getURL(page);
  const [tab] = await chrome.runtime.getContexts({ contextTypes: ["TAB"], documentUrls: [url] });
  if (!tab) return chrome.tabs.create({ url });
  await chrome.tabs.update(tab.tabId, { active: true });
  await chrome.windows.update(tab.windowId, { focused: true });
}
chrome.runtime.onInstalled.addListener(({ reason }) => reason === "install" && chrome.tabs.create({ url: "https://www.reblet.com/jobs" }));
chrome.action.onClicked.addListener(() => openPage(LIST));

// One record per followed tab, kept until the tab or the browser closes. Changes run one at a time.
const key = (tabId) => `tab-${tabId}`;
const read = async (tabId) => (await chrome.storage.session.get(key(tabId)))[key(tabId)] ?? null;
let queue = Promise.resolve();
function change(tabId, edit) {
  const run = queue.then(async () => {
    const next = edit(await read(tabId));
    if (next) await chrome.storage.session.set({ [key(tabId)]: next });
    return next;
  });
  queue = run.catch(() => {});
  return run;
}

// Pressing Apply on Reblet opens the company's page in a new tab. Only those tabs, and tabs opened from them, are
// followed; every other tab is left alone.
const REBLET = /^(https:\/\/(www\.)?reblet\.com|http:\/\/localhost:3000)\//;
// Where Apply buttons are: job pages, job lists and company pages.
const JOBS = /^(https:\/\/(www\.)?reblet\.com|http:\/\/localhost:3000)\/(jobs|companies)(?=[/?#]|$)/;
chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
  if (REBLET.test(url)) return;
  const [source, before] = await Promise.all([chrome.tabs.get(sourceTabId).catch(() => null), read(sourceTabId)]);
  if (!before && !JOBS.test(source?.url ?? "")) return;
  await change(tabId, () => ({ status: "opening", title: "", name: before?.name, company: before?.company, url, left: [], answers: [], opens: before?.opens ?? 0, auto: before?.auto ?? false, since: Date.now() }));
  // The form opened in its own tab: that one is the application now.
  if (before?.status === "opening") await change(sourceTabId, (item) => item && { ...item, status: "moved" });
  const run = await getRun();
  if (run?.tabId === sourceTabId) {
    await setRun({ tabId });
    chrome.tabs.remove(sourceTabId).catch(() => {});
  }
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

const FILES = ["theme.js", "match.js", "fill.js", "panel.js"];
chrome.webNavigation.onCompleted.addListener(async ({ tabId, frameId, url }) => {
  if (!url.startsWith("https://") || REBLET.test(url) || !(await read(tabId))) return;
  // The page can close or move on in the meantime.
  await chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, files: FILES }).catch(() => {});
});

// The same job, whatever tracking the link carries.
function jobKey(url) {
  const u = new URL(url);
  for (const name of [...u.searchParams.keys()]) if (/^(utm_|gh_src|source$|ref$)/.test(name)) u.searchParams.delete(name);
  return u.origin + u.pathname.replace(/\/$/, "") + u.search;
}

async function remember(job) {
  const { applied = [] } = await chrome.storage.local.get("applied");
  await chrome.storage.local.set({ applied: [...applied.filter((j) => j !== job), job].slice(-2000) });
}

// Answers they gave by hand on one form, for the same questions on the next.
let learning = Promise.resolve();
function learn(answers) {
  learning = learning.then(async () => {
    const { memory = {} } = await chrome.storage.local.get("memory");
    const news = answers.filter(([question, answer]) => memory[question] !== answer);
    if (!news.length) return;
    const all = Object.entries(memory).filter(([question]) => !news.some(([q]) => q === question));
    await chrome.storage.local.set({ memory: Object.fromEntries([...all, ...news].slice(-1000)), learnedAt: Date.now() });
  }).catch((e) => console.error("[Reblet]", e));
  return learning;
}

// ---- The plan, kept by Reblet's server ----

// Which Reblet this is used with: the last one its box was open on.
const site = async () => (await chrome.storage.local.get("site")).site ?? "https://www.reblet.com";

// Asks the server with the person's own Reblet sign-in. Null: no answer.
async function ask(path, body) {
  try {
    const res = await fetch(`${await site()}/api/auto-apply/${path}`, {
      credentials: "include",
      cache: "no-store",
      ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
    return res.status < 500 && res.headers.get("content-type")?.includes("json") && res.status !== 404 ? await res.json() : null;
  } catch {
    return null;
  }
}

// A made-up id for this browser: auto apply runs in one browser at a time.
async function browserId() {
  const { browser } = await chrome.storage.local.get("browser");
  if (browser) return browser;
  const made = crypto.randomUUID();
  await chrome.storage.local.set({ browser: made });
  return made;
}

// What the box shows, asked again every half minute and after each application.
let plan = null;
let planAt = 0;
let planAsking = null;
function getPlan(fresh = false) {
  if (!fresh && Date.now() - planAt < 30_000) return plan;
  planAsking ??= ask("access").then((answer) => {
    plan = answer;
    planAt = Date.now();
    planAsking = null;
    return plan;
  });
  return planAsking;
}

// Before every application. Gives back { pass } or { no: why }.
async function takePass(job) {
  const body = { browser: await browserId(), host: new URL(job).hostname };
  for (let i = 0; i < 20; i++) {
    const answer = (await ask("pass", body)) ?? { no: "offline" };
    // The last places are held by ones whose pages haven't answered yet.
    if (answer.no !== "pending") return answer.pass ? answer : { no: answer.no ?? "offline" };
    await new Promise((r) => setTimeout(r, 3000));
  }
  return { no: "limit" };
}

// How it went, told once.
async function report(tabId, result) {
  let pass = null;
  await change(tabId, (item) => {
    pass = item?.pass;
    return pass && { ...item, pass: null };
  });
  if (!pass) return;
  await ask("result", { pass, result });
  planAt = 0;
}

const WHY = {
  limit: () => (plan?.tier === "premium" ? "That's all Premium sends in a day. More tomorrow." : "You've used today's free applications."),
  elsewhere: () => "You started auto apply in another browser, so it stopped here.",
  shared: () => "Someone else already used today's free applications in this browser.",
  signin: () => "Sign in to Reblet with Google first.",
  offline: () => "Reblet isn't answering. Try again in a minute.",
};

async function readFont() {
  const bytes = new Uint8Array(await (await fetch("fonts/anaheim.woff2")).arrayBuffer());
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
}

async function fromPage(message, sender) {
  const tabId = sender.tab.id;
  switch (message.type) {
    case "font":
      return readFont();
    case "learn":
      return learn(message.answers);
    case "state":
      return read(tabId);
    case "may-open": {
      const item = await change(tabId, (item) => item && { ...item, opens: item.opens + 1 });
      return Boolean(item && item.opens <= 3);
    }
    case "filled": {
      await change(tabId, (item) => item && !item.sentAt && {
        ...item, status: "filled", title: sender.tab.title, url: sender.tab.url, job: jobKey(sender.url), frameId: sender.frameId, left: message.left, answers: message.answers, asks: message.asks, since: item.status === "filled" ? item.since : Date.now(),
      });
      return true;
    }
    case "sent-by-hand": {
      const item = await change(tabId, (item) => item && { ...item, status: "sending", sentAt: Date.now() });
      if (item?.job) await remember(item.job);
      return true;
    }
    case "result":
      await change(tabId, (item) => item?.sentAt && { ...item, status: message.status });
      await report(tabId, message.status === "sent" ? "sent" : "failed");
      return true;
  }
}

// Sends the ones the person chose, as they saw them. `seen` holds each tab's answers from the list, so a form that
// changed after they looked isn't sent. Gives back why it stopped early, if it did.
async function applyAll(seen) {
  for (const { tabId, answers } of seen) {
    const item = await read(tabId);
    const { applied = [] } = await chrome.storage.local.get("applied");
    if (item?.auto && (await getRun())?.tabId === tabId && (await getRun()).status !== "running") continue; // They pressed Stop.
    if (!item || item.status !== "filled" || item.left.length || applied.includes(item.job)) continue;
    const { pass, no } = await takePass(item.job);
    // Not for free: they can still press Submit on the page themselves.
    if (no) await change(tabId, (i) => i && { ...i, held: no });
    if (no === "site") continue;
    if (no) return no;
    if (item.auto && (await getRun())?.tabId === tabId && (await getRun()).status !== "running") {
      // They pressed Stop while the server was answering.
      await ask("result", { pass, result: "back" });
      continue;
    }
    // Noted before sending: if anything stops half way, it's never sent twice.
    await remember(item.job);
    await change(tabId, (i) => ({ ...i, status: "sending", sentAt: Date.now(), pass, held: undefined }));
    const sent = await chrome.tabs.sendMessage(tabId, { type: "submit", answers }, { frameId: item.frameId }).catch(() => null);
    if (sent === false) {
      // The page refused before pressing anything.
      await chrome.storage.local.set({ applied });
      await change(tabId, (i) => ({ ...i, status: "filled", sentAt: undefined, refused: true }));
      await report(tabId, "back");
    } else if (sent === null) {
      await change(tabId, (i) => ({ ...i, status: "check" }));
      await report(tabId, "failed");
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === "open-details") return void openPage(DETAILS);
  if (message.type === "open-list") return void openPage(LIST);
  if (message.type === "plan") {
    if (!REBLET.test(sender.url)) return;
    const origin = new URL(sender.url).origin;
    site().then(async (now) => {
      if (now !== origin) await chrome.storage.local.set({ site: origin });
      return getPlan(message.fresh || now !== origin);
    }).then(reply, () => reply(null));
    return true;
  }
  if (message.type?.startsWith("run")) {
    // Only the box on Reblet, and the list, may start or stop it.
    if (!REBLET.test(sender.url) && sender.url !== chrome.runtime.getURL(LIST)) return;
    const work = message.type === "run-start" ? startRun(message, sender) : message.type === "run-stop" ? endRun("Stopped.") : getRun();
    work.then((run) => reply(run?.refused ? run : run && { status: run.status, why: run.why, limit: run.limit, sent: run.sent, needs: run.needs, skipped: run.skipped, now: run.now }), () => reply(null));
    return true;
  }
  if (message.type === "open-later") {
    if (sender.url === chrome.runtime.getURL(LIST)) openLater(message.id);
    return;
  }
  // Only the list page may send applications, never a script running on a company's page.
  if (message.type === "apply-all") {
    if (sender.url === chrome.runtime.getURL(LIST)) {
      browserId().then((browser) => ask("start", { browser })).then((now) => {
        if (!now || now.error || now.no) return reply({ why: WHY[!now ? "offline" : now.no ?? "signin"]() });
        return applyAll(message.seen).then((no) => reply({ why: no ? WHY[no]() : "" }));
      }).catch(() => reply(null));
      return true;
    }
    return;
  }
  fromPage(message, sender).then(reply, () => reply(null));
  return true;
});

// Applying by itself. "Start applying" on a Reblet list gives the jobs and the number; this opens them one at a time in a
// window of its own, waits for panel.js to fill the form in, and sends it if nothing is left to answer. Jobs that need the person are put
// aside and never hold it up. It stops at the number, when the list ends, or when the person says so.
const RUN = "run";
const MAX_OPEN = 10; // Tabs left open for the person's answers. More are closed and kept as links, and it carries on.
const MAX_TRIED = 200; // Jobs opened in one go.
const MAX_PAGES = 20; // Pages of the list read in one go.
const PER_COMPANY = 2; // More than this at once looks like spam to a company, and asks the person the same things again.
const getRun = async () => (await chrome.storage.session.get(RUN))[RUN] ?? null;
let runQueue = Promise.resolve();
function setRun(patch) {
  const next = runQueue.then(async () => {
    const run = { ...(await getRun()), ...patch };
    await chrome.storage.session.set({ [RUN]: run });
    return run;
  });
  runQueue = next.catch(() => {});
  return next;
}

// Sites whose forms go through well come first. A company's own page can hold one of their forms, which its link tells.
const easy = (url, sites) => sites.includes(new URL(url).hostname) || /[?&](gh_jid|ashby_jid)=/.test(url);
// Free runs go only there.
const pick = (jobs, sites, free) => [...jobs.filter((j) => easy(j.url, sites)), ...(free ? [] : jobs.filter((j) => !easy(j.url, sites)))];

async function startRun({ jobs, next, limit }, sender) {
  if ((await getRun())?.status === "running") return getRun();
  // The server says what the plan allows; starting here stops it in any other browser.
  const now = await ask("start", { browser: await browserId() });
  if (!now || now.error || now.no) return { refused: WHY[!now ? "offline" : now.no ?? "signin"]() };
  plan = now;
  planAt = Date.now();
  if (!now.left) return { refused: WHY.limit() };
  const free = now.tier !== "premium";
  // Ones put aside before they answered something new may be complete now, so those go first.
  const { details, learnedAt = 0 } = await chrome.storage.local.get(["details", "learnedAt"]);
  const since = Math.max(learnedAt, details?.savedAt ?? 0);
  const retry = (await records()).filter(([k, i]) => k.startsWith("later-") && i.at < since).map(([, i]) => ({ title: i.name, company: i.company, url: i.url, retry: true }));
  jobs = pick([...retry, ...jobs], now.sites, free);
  const run = await setRun({ status: "running", why: "", limit: free ? now.left : Math.min(50, now.left, Math.max(1, Number(limit) || 10)), free, sites: now.sites, pages: 1, jobs, next, listTab: sender.tab.id, sent: 0, needs: 0, skipped: 0, companies: {}, seen: [], log: [], now: "", job: null, tabId: null, windowId: null });
  // Wakes this up again if Chrome puts it to sleep half way.
  await chrome.alarms.create(RUN, { periodInMinutes: 0.5 });
  step();
  return run;
}

async function endRun(why) {
  await chrome.alarms.clear(RUN);
  const run = await getRun();
  if (run?.status !== "running") return run;
  return setRun({ status: "done", why, now: "" });
}

chrome.alarms.onAlarm.addListener(({ name }) => name === RUN && step());

let stepping = false;
async function step() {
  if (stepping) return;
  stepping = true;
  try {
    while ((await getRun())?.status === "running") {
      await runOnce(await getRun());
      await new Promise((r) => setTimeout(r, 1000));
    }
  } catch (e) {
    console.error("[Reblet]", e);
  } finally {
    stepping = false;
  }
}

const records = async () => Object.entries(await chrome.storage.session.get(null)).filter(([k]) => /^(tab|later)-/.test(k));

// Too many open tabs slow the computer down, so past MAX_OPEN a job is kept as a link and filled in again when opened.
async function putAside(run) {
  const item = await read(run.tabId);
  const open = (await records()).filter(([k, i]) => k.startsWith("tab-") && i.auto && i.status === "filled").length;
  // Free runs look through many jobs for the few that go by themselves.
  if (item?.status !== "filled" || open <= (run.free ? 0 : MAX_OPEN)) return;
  await chrome.storage.session.set({ [`later-${jobKey(run.job.url)}`]: { status: "later", at: Date.now(), title: `${run.job.title} at ${run.job.company}`, name: run.job.title, company: run.job.company, url: run.job.url, job: item.job, left: item.left, asks: item.asks, answers: [] } });
  await chrome.tabs.remove(run.tabId).catch(() => {});
}

async function openLater(id) {
  const item = (await chrome.storage.session.get(id))[id];
  if (!id.startsWith("later-") || !item) return;
  const tab = await chrome.tabs.create({ url: "about:blank" });
  await change(tab.id, () => ({ status: "opening", title: item.title, name: item.name, company: item.company, url: item.url, left: [], answers: [], opens: 0, auto: false, since: Date.now() }));
  await chrome.storage.session.remove(id);
  await chrome.tabs.update(tab.id, { url: item.url });
}

// How the job that's open now ended. Its tab stays only if the person has something to do there.
async function finish(run, result) {
  const sent = result === "sent";
  if (sent || result === "skipped") await chrome.tabs.remove(run.tabId).catch(() => {});
  if (result === "needs") await putAside(run);
  const company = run.job.company;
  await setRun({
    tabId: null, job: null, now: "",
    [result]: run[result] + 1,
    companies: result !== "skipped" ? { ...run.companies, [company]: (run.companies[company] ?? 0) + 1 } : run.companies,
    log: [...run.log, { ...run.job, result }].slice(-300),
  });
}

async function runOnce(run) {
  const { applied = [] } = await chrome.storage.local.get("applied");
  if (run.tabId) {
    const item = await read(run.tabId);
    const age = Date.now() - (item?.since ?? 0);
    if (!item) return finish(run, "skipped"); // They closed the tab.
    if (item.status === "sent") return finish(run, "sent");
    if (item.status === "check") return finish(run, "needs");
    if (item.status === "sending") {
      // The page went somewhere panel.js can't tell from. It's for them to look at; the others carry on.
      if (Date.now() - item.sentAt < 60_000) return;
      await change(run.tabId, (i) => ({ ...i, status: "check" }));
      await report(run.tabId, "failed");
      return finish(run, "needs");
    }
    if (item.status !== "filled") return age > 40_000 ? finish(run, "skipped") : undefined; // No form found.
    if (applied.includes(item.job)) return finish(run, "skipped");
    // A moment for the page to settle, longer when something like an upload may still be finishing.
    if (item.left.length) return age > 8_000 ? finish(run, "needs") : undefined;
    if (run.free && !run.sites.includes(new URL(item.job).hostname)) return finish(run, "skipped");
    if (age < 2_500) return;
    const no = await applyAll([{ tabId: run.tabId, answers: item.answers }]);
    if (no) {
      // Filled in and left open, for them to send.
      await setRun({ tabId: null, job: null });
      return endRun(WHY[no]());
    }
    const after = await read(run.tabId);
    if (after?.held === "site") return finish(run, "skipped");
    if (after?.refused) return finish(run, "needs");
    return;
  }

  if (run.sent >= run.limit) return endRun(run.free ? "Done. That's today's free applications." : "Done.");
  if (run.sent + run.needs + run.skipped >= MAX_TRIED) return endRun(`Tried ${MAX_TRIED} jobs.`);

  const [job, ...jobs] = run.jobs;
  if (!job) {
    if (run.pages >= MAX_PAGES) return endRun(run.free ? "No more jobs here that the free plan can send. Try another field." : "Looked through 20 pages. Press Start to go on.");
    // Slowly: Reblet's firewall counts these as page loads.
    await new Promise((r) => setTimeout(r, 3000));
    const more = run.next && (await chrome.tabs.sendMessage(run.listTab, { type: "more", url: run.next }).catch(() => null));
    if (!more?.jobs.length) return endRun("No more jobs in this list.");
    return setRun({ pages: run.pages + 1, jobs: pick(more.jobs, run.sites, run.free), next: more.next });
  }
  const id = jobKey(job.url);
  await setRun({ jobs, seen: [...run.seen, id] });
  // One that's waiting for them already isn't opened a second time.
  const waiting = (await records()).some(([k, i]) => !(job.retry && k.startsWith("later-")) && (i.job === id || (i.url && jobKey(i.url) === id)));
  if (waiting || run.seen.includes(id) || applied.includes(id) || (run.companies[job.company] ?? 0) >= PER_COMPANY) return;

  // Recorded before the page loads, so it's followed from the start. A window of its own, so it isn't in their way and
  // the page isn't slowed down like a hidden tab.
  const blank = { url: "about:blank" };
  let tab = run.windowId && (await chrome.tabs.create({ ...blank, windowId: run.windowId }).catch(() => null));
  if (!tab) [tab] = (await chrome.windows.create({ ...blank, focused: false, width: 1000, height: 800 })).tabs;
  await change(tab.id, () => ({ status: "opening", title: `${job.title} at ${job.company}`, name: job.title, company: job.company, url: job.url, left: [], answers: [], opens: 0, auto: true, since: Date.now() }));
  // Stopped in the meantime: nothing more is opened.
  if ((await getRun()).status !== "running") return void chrome.tabs.remove(tab.id);
  await chrome.storage.session.remove(`later-${id}`);
  await setRun({ tabId: tab.id, windowId: tab.windowId, job, now: `${job.title} at ${job.company}` });
  await chrome.tabs.update(tab.id, { url: job.url });
}
