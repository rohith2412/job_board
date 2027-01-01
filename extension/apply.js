// The list of jobs whose forms are filled in, and the one button that sends them.
if (window !== window.top) document.documentElement.classList.add("framed");

const list = document.getElementById("list");
const intro = document.getElementById("intro");
const apply = document.getElementById("apply");
const problem = document.getElementById("problem");
const skipped = new Set(); // Tabs the person unticked.
let items = [];
let memory = {}; // Their answers so far.

const h = (tag, props = {}, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

const ready = (item) => item.status === "filled" && !item.left.length && !item.before;
const chosen = () => items.filter((item) => ready(item) && !skipped.has(item.tabId));

function status(item) {
  if (item.status === "opening") return ["", "Looking for the form. Open the tab if this stays here."];
  if (item.status === "sending") return ["", "Sending…"];
  if (item.status === "sent") return ["good", "Applied"];
  if (item.status === "check") return ["warn", "Submit was pressed, but it may need something from you. Open the tab and look."];
  if (item.before) return ["warn", "You sent this one before, so it won't be sent again."];
  if (item.left.length) return ["warn", item.left.length === 1 ? "1 question for you" : `${item.left.length} questions for you`];
  if (item.held === "site") return ["good", "Ready. Press Apply and send this one yourself"];
  return ["good", item.refused ? "It changed while sending, so it wasn't sent. Read it again." : "Ready"];
}

// "Job Application for Engineer at Acme" and "Engineer @ Acme" are how companies name their pages.
function nameOf(item) {
  if (item.name) return [item.name, item.company ?? ""];
  const title = (item.title || new URL(item.url).hostname).replace(/^job application for /i, "");
  const [, name, company] = title.match(/^(.+) (?:at|@) (.+)$/) ?? [];
  return name ? [name, company] : [title, item.title ? new URL(item.url).hostname : ""];
}

function row(item, open) {
  const [tone, text] = status(item);
  const [name, company] = nameOf(item);
  const mark = ready(item)
    ? h("input", { type: "checkbox", checked: !skipped.has(item.tabId), onchange: (e) => (e.target.checked ? skipped.delete(item.tabId) : skipped.add(item.tabId), foot()) })
    : h("span", { className: "tile", textContent: (company || name).slice(0, 1).toUpperCase() });
  mark.setAttribute(ready(item) ? "aria-label" : "aria-hidden", ready(item) ? `Apply to ${name}` : "true");
  const asks = item.status !== "sent" && !item.before && item.left.length > 0;
  const more = asks || item.answers.length > 0;
  const details = h("details", { open }, h("summary", { textContent: asks ? "See questions" : "See answers" }),
    asks
      ? h("ul", { className: "asks" }, ...item.left.map((l) => h("li", { textContent: l })))
      : h("dl", {}, ...item.answers.flatMap(([q, a]) => [h("dt", { textContent: q || "No question shown" }), h("dd", { textContent: a })])));
  details.dataset.tab = item.tabId;
  // Straight to that job's filled-in form, where they press Submit themselves.
  const waiting = ["filled", "later"].includes(item.status) && !item.before;
  const go = h("button", { className: "go", type: "button", textContent: waiting ? (item.left.length ? "Answer" : "Apply") : "Open", onclick: async () => {
    if (item.status === "later") return chrome.runtime.sendMessage({ type: "open-later", id: item.id });
    const tab = await chrome.tabs.update(item.tabId, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    if (waiting) await chrome.tabs.sendMessage(item.tabId, { type: "show" }, { frameId: item.frameId }).catch(() => {});
  } });
  return h("li", { className: "job" }, h("span", { className: "mark" }, mark), h("div", {}, h("p", { className: "title", textContent: name }), h("p", { className: "sub" }, ...(company ? [h("b", { textContent: company }), " · "] : []), h("span", { className: tone, textContent: text })), ...(more ? [details] : [])), go);
}

// Ready ones first, then what needs them, then the rest.
const GROUPS = [
  ["Ready to send", ready],
  ["Needs you", (item) => !item.before && (item.status === "check" || (["filled", "later"].includes(item.status) && item.left.length > 0))],
  ["In progress", (item) => ["opening", "sending"].includes(item.status)],
  ["Done", () => true],
];

function foot() {
  const n = chosen().length;
  apply.disabled = !n;
  apply.textContent = n ? (n === 1 ? "Apply to 1 job" : `Apply to all ${n} jobs`) : "Nothing ready to send";
}

// How "Start applying" is going, or went.
function drawRun(run) {
  const box = document.getElementById("run");
  box.hidden = !run;
  if (!run) return;
  const going = run.status === "running";
  const sent = run.log.filter((l) => l.result === "sent");
  const open = box.querySelector("details")?.open ?? false;
  box.replaceChildren(
    h("p", { className: "title", textContent: going ? "Applying for you" : run.why }),
    h("p", { textContent: `${run.sent} of ${run.limit} sent. ${run.needs} need you, ${run.skipped} skipped.` }),
    ...(run.now ? [h("p", { textContent: `Now: ${run.now}` })] : []),
    ...(sent.length ? [h("details", { open }, h("summary", { textContent: "Jobs applied to" }), ...sent.map((l) => h("p", { textContent: `${l.title} at ${l.company}` })))] : []),
    ...(going ? [h("button", { className: "link", type: "button", textContent: "Stop", onclick: () => chrome.runtime.sendMessage({ type: "run-stop" }) })] : []),
  );
}

// Every question still open, asked once whatever number of jobs wait for it.
const form = document.getElementById("questions");
const typed = new Map();
let shown = "";
function drawQuestions() {
  const all = new Map();
  for (const item of items) {
    if (item.before || !["filled", "later"].includes(item.status)) continue;
    for (const ask of item.asks ?? []) {
      // Answered already, for one that's filled in again only when it's opened.
      if (ask.key in memory) continue;
      const seen = all.get(ask.key) ?? { ...ask, jobs: [] };
      seen.jobs.push(nameOf(item)[1] || nameOf(item)[0]);
      seen.options ??= ask.options;
      all.set(ask.key, seen);
    }
  }
  const asks = [...all.values()].sort((a, b) => b.jobs.length - a.jobs.length);
  const now = JSON.stringify(asks);
  // Not swapped out while they're answering.
  if (now === shown || form.contains(document.activeElement)) return;
  shown = now;
  form.hidden = !asks.length;
  form.replaceChildren(
    h("div", { className: "group", textContent: `Questions to answer once (${asks.length})` }),
    ...asks.map(({ key, label, options, jobs }, i) => {
      const id = `ask-${i}`;
      const box = options
        ? h("select", { id }, h("option", { value: "", textContent: "Choose" }), ...options.map((o) => h("option", { value: o, textContent: options.length === 1 ? "Yes, tick this box for me" : o })))
        : h("input", { id, type: "text" });
      box.value = typed.get(key) ?? "";
      box.addEventListener("input", () => typed.set(key, box.value));
      return h("div", { className: "ask" }, h("label", { htmlFor: id, textContent: label }), box, h("small", { textContent: jobs.length === 1 ? jobs[0] : `${jobs.length} jobs: ${[...new Set(jobs)].slice(0, 3).join(", ")}` }));
    }),
    h("button", { className: "main", textContent: "Save answers" }),
  );
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const answers = [...typed].map(([key, value]) => [key, value.trim()]).filter(([, value]) => value);
  if (!answers.length) return;
  document.activeElement?.blur();
  await chrome.runtime.sendMessage({ type: "learn", answers });
  typed.clear();
  draw();
});
form.addEventListener("focusout", () => setTimeout(drawQuestions, 300));

async function draw() {
  const [all, { applied = [], memory: kept = {} }] = await Promise.all([chrome.storage.session.get(null), chrome.storage.local.get(["applied", "memory"])]);
  items = Object.entries(all).filter(([k, item]) => /^(tab|later)-/.test(k) && item.status !== "moved").map(([k, item]) => ({ ...item, before: applied.includes(item.job), id: k, tabId: k.startsWith("tab-") ? Number(k.slice(4)) : k }));
  memory = kept;
  drawRun(all.run);
  drawQuestions();
  intro.textContent = items.length
    ? "Answer each question once below and it goes into every job that asks it. Then send all the ready ones with the button at the bottom."
    : "Nothing here yet. Press Apply on jobs on Reblet, and each one shows up here filled in.";
  const open = new Set([...list.querySelectorAll("details[open]")].map((d) => d.dataset.tab));
  let rest = items;
  list.replaceChildren(...GROUPS.flatMap(([name, fits]) => {
    const group = rest.filter(fits);
    rest = rest.filter((item) => !fits(item));
    return group.length ? [h("li", { className: "group", textContent: `${name} (${group.length})` }), ...group.map((item) => row(item, open.has(String(item.tabId))))] : [];
  }));
  foot();
}

apply.addEventListener("click", () => {
  const seen = chosen().map(({ tabId, answers }) => ({ tabId, answers }));
  apply.disabled = true;
  if (!seen.length) return;
  problem.textContent = "";
  chrome.runtime.sendMessage({ type: "apply-all", seen }).then((answer) => {
    problem.textContent = answer?.why ?? "";
    draw();
  }, () => draw());
});
document.getElementById("details").addEventListener("click", () => (window === window.top ? chrome.runtime.sendMessage({ type: "open-details" }) : window.open("details.html", "_self")));
chrome.storage.session.onChanged.addListener(draw);
draw();
