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
chrome.runtime.onInstalled.addListener(({ reason }) => reason === "install" && openPage(DETAILS));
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

// Pressing Apply on a Reblet job opens the company's page in a new tab. Only those tabs, and tabs opened from them, are
// followed; every other tab is left alone.
const JOB_PAGE = /^(https:\/\/(www\.)?reblet\.com|http:\/\/localhost:3000)\/jobs\/[^/?#]+/;
chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
  if (JOB_PAGE.test(url)) return;
  const [source, before] = await Promise.all([chrome.tabs.get(sourceTabId).catch(() => null), read(sourceTabId)]);
  if (!before && !JOB_PAGE.test(source?.url ?? "")) return;
  await change(tabId, () => ({ status: "opening", title: "", url, left: [], answers: [], opens: before?.opens ?? 0 }));
  // The form opened in its own tab: that one is the application now.
  if (before?.status === "opening") await change(sourceTabId, (item) => item && { ...item, status: "moved" });
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

const FILES = ["match.js", "fill.js", "panel.js"];
chrome.webNavigation.onCompleted.addListener(async ({ tabId, frameId, url }) => {
  if (!url.startsWith("https://") || /^https:\/\/(www\.)?reblet\.com\//.test(url) || !(await read(tabId))) return;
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
        ...item, status: "filled", title: sender.tab.title, url: sender.tab.url, job: jobKey(sender.url), frameId: sender.frameId, left: message.left, answers: message.answers,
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
  if (message.type === "apply-all") {
    if (sender.url === chrome.runtime.getURL(LIST)) applyAll(message.seen);
    return;
  }
  fromPage(message, sender).then(reply, () => reply(null));
  return true;
});
