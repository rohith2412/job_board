// Opens the page where people save their details: on install, from the toolbar, and from the box on a form.
const open = () => chrome.runtime.openOptionsPage();
chrome.runtime.onInstalled.addListener(({ reason }) => reason === "install" && open());
chrome.action.onClicked.addListener(open);
chrome.runtime.onMessage.addListener((message) => {
  if (message === "open-details") open();
});

// Pressing Apply on a Reblet job opens the company's page in a new tab. Only those tabs, and tabs opened from them, get
// the box; every other tab is left alone.
const JOB_PAGE = /^(https:\/\/(www\.)?reblet\.com|http:\/\/localhost:3000)\/jobs\/[^/?#]+/;
const FILES = ["match.js", "fill.js", "panel.js"];
const key = (tabId) => `tab-${tabId}`;
const followed = async (tabId) => Boolean((await chrome.storage.session.get(key(tabId)))[key(tabId)]);

chrome.webNavigation.onCreatedNavigationTarget.addListener(async ({ sourceTabId, tabId, url }) => {
  if (JOB_PAGE.test(url)) return;
  const source = await chrome.tabs.get(sourceTabId).catch(() => null);
  if (JOB_PAGE.test(source?.url ?? "") || (await followed(sourceTabId))) await chrome.storage.session.set({ [key(tabId)]: true });
});
chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(key(tabId)));

chrome.webNavigation.onCompleted.addListener(async ({ tabId, frameId, url }) => {
  if (!url.startsWith("https://") || !(await followed(tabId))) return;
  // Back on Reblet: nothing to fill in there.
  if (/^https:\/\/(www\.)?reblet\.com\//.test(url)) return;
  // The page can close or move on in the meantime.
  await chrome.scripting.executeScript({ target: { tabId, frameIds: [frameId] }, files: FILES }).catch(() => {});
});
