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
  await change(tabId, () => ({ status: "opening", title: "", url, left: [], answers: [], opens: before?.opens ?? 0, auto: before?.auto ?? false, since: Date.now() }));
  // The form opened in its own tab: that one is the application now.
  if (before?.status === "opening") await change(sourceTabId, (item) => item && { ...item, status: "moved" });
  const run = await getRun();
  if (run?.tabId === sourceTabId) {
    await setRun({ tabId });
    chrome.tabs.remove(sourceTabId).catch(() => {});
  }
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

const FILES = ["match.js", "fill.js", "panel.js"];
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

async function fromPage(message, sender) {
  const tabId = sender.tab.id;
  switch (message.type) {
    case "state":
      return read(tabId);
    case "may-open": {
      const item = await change(tabId, (item) => item && { ...item, opens: item.opens + 1 });
      return Boolean(item && item.opens <= 3);
    }
    case "filled": {
      await change(tabId, (item) => item && !item.sentAt && {
        ...item, status: "filled", title: sender.tab.title, url: sender.tab.url, job: jobKey(sender.url), frameId: sender.frameId, left: message.left, answers: message.answers, since: item.status === "filled" ? item.since : Date.now(),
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
      return true;
  }
}

// Sends the ones the person chose, as they saw them. `seen` holds each tab's answers from the list, so a form that
// changed after they looked isn't sent.
async function applyAll(seen) {
  for (const { tabId, answers } of seen) {
    const item = await read(tabId);
    const { applied = [] } = await chrome.storage.local.get("applied");
    if (item?.auto && (await getRun())?.tabId === tabId && (await getRun()).status !== "running") continue; // They pressed Stop.
    if (!item || item.status !== "filled" || item.left.length || applied.includes(item.job)) continue;
    // Noted before sending: if anything stops half way, it's never sent twice.
    await remember(item.job);
    await change(tabId, (i) => ({ ...i, status: "sending", sentAt: Date.now() }));
    const sent = await chrome.tabs.sendMessage(tabId, { type: "submit", answers }, { frameId: item.frameId }).catch(() => null);
    if (sent === false) {
      // The page refused before pressing anything.
      await chrome.storage.local.set({ applied });
      await change(tabId, (i) => ({ ...i, status: "filled", sentAt: undefined, refused: true }));
    } else if (sent === null) await change(tabId, (i) => ({ ...i, status: "check" }));
    await new Promise((r) => setTimeout(r, 1000));
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message.type === "open-details") return void openPage(DETAILS);
  if (message.type === "open-list") return void openPage(LIST);
  // Only the list page may send applications, never a script running on a company's page.
  if (message.type?.startsWith("run")) {
    // Only the box on Reblet, and the list, may start or stop it.
    if (!REBLET.test(sender.url) && sender.url !== chrome.runtime.getURL(LIST)) return;
    const work = message.type === "run-start" ? startRun(message, sender) : message.type === "run-stop" ? endRun("Stopped.") : getRun();
    work.then((run) => reply(run && { status: run.status, why: run.why, limit: run.limit, sent: run.sent, needs: run.needs, skipped: run.skipped, now: run.now }), () => reply(null));
    return true;
  }
  if (message.type === "apply-all") {
    if (sender.url === chrome.runtime.getURL(LIST)) applyAll(message.seen);
    return;
  }
  fromPage(message, sender).then(reply, () => reply(null));
  return true;
});

// Applying by itself. "Start applying" on a Reblet list gives the jobs and the number; this opens them one at a time in a
// window of its own, waits for panel.js to fill the form in, and sends it if nothing is left to answer. It stops at the
// number, when the list ends, or when the person says so.
const RUN = "run";
const MAX_WAITING = 15; // Tabs left open for the person's answers before it stops.
const PER_COMPANY = 2; // More than this at once looks like spam to a company.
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

async function startRun({ jobs, next, limit }, sender) {
  if ((await getRun())?.status === "running") return getRun();
  const run = await setRun({ status: "running", why: "", limit: Math.min(50, Math.max(1, Number(limit) || 10)), jobs, next, listTab: sender.tab.id, sent: 0, needs: 0, skipped: 0, companies: {}, seen: [], log: [], now: "", job: null, tabId: null, windowId: null });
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

// How the job that's open now ended. Its tab stays only if the person has something to do there.
async function finish(run, result) {
  const sent = result === "sent";
  if (sent || result === "skipped") await chrome.tabs.remove(run.tabId).catch(() => {});
  const company = run.job.company;
  await setRun({
    tabId: null, job: null, now: "",
    [result]: run[result] + 1,
    companies: sent ? { ...run.companies, [company]: (run.companies[company] ?? 0) + 1 } : run.companies,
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
    if (item.status === "sending") return;
    if (item.status !== "filled") return age > 40_000 ? finish(run, "skipped") : undefined; // No form found.
    if (applied.includes(item.job)) return finish(run, "skipped");
    // A moment for the page to settle, longer when something like an upload may still be finishing.
    if (item.left.length) return age > 8_000 ? finish(run, "needs") : undefined;
    if (age < 2_500) return;
    await applyAll([{ tabId: run.tabId, answers: item.answers }]);
    if ((await read(run.tabId))?.refused) return finish(run, "needs");
    return;
  }

  if (run.sent >= run.limit) return endRun("Done.");
  if (run.needs >= MAX_WAITING) return endRun(`Paused: ${run.needs} jobs need you first.`);

  const [job, ...jobs] = run.jobs;
  if (!job) {
    const more = run.next && (await chrome.tabs.sendMessage(run.listTab, { type: "more", url: run.next }).catch(() => null));
    if (!more?.jobs.length) return endRun("No more jobs in this list.");
    return setRun({ jobs: more.jobs, next: more.next });
  }
  const id = jobKey(job.url);
  await setRun({ jobs, seen: [...run.seen, id] });
  if (run.seen.includes(id) || applied.includes(id) || (run.companies[job.company] ?? 0) >= PER_COMPANY) return;

  // Recorded before the page loads, so it's followed from the start. A window of its own, so it isn't in their way and
  // the page isn't slowed down like a hidden tab.
  const blank = { url: "about:blank" };
  let tab = run.windowId && (await chrome.tabs.create({ ...blank, windowId: run.windowId }).catch(() => null));
  if (!tab) [tab] = (await chrome.windows.create({ ...blank, focused: false, width: 1000, height: 800 })).tabs;
  await change(tab.id, () => ({ status: "opening", title: `${job.title} at ${job.company}`, url: job.url, left: [], answers: [], opens: 0, auto: true, since: Date.now() }));
  // Stopped in the meantime: nothing more is opened.
  if ((await getRun()).status !== "running") return void chrome.tabs.remove(tab.id);
  await setRun({ tabId: tab.id, windowId: tab.windowId, job, now: `${job.title} at ${job.company}` });
  await chrome.tabs.update(tab.id, { url: job.url });
}
