// The list of jobs whose forms are filled in, and the one button that sends them.
if (window !== window.top) document.documentElement.classList.add("framed");

const list = document.getElementById("list");
const intro = document.getElementById("intro");
const apply = document.getElementById("apply");
const skipped = new Set(); // Tabs the person unticked.
let items = [];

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
  if (item.left.length) return ["warn", `Needs your answer: ${item.left.join(" · ")}`];
  return ["good", item.refused ? "It changed while sending, so it wasn't sent. Read it again." : "Ready"];
}

function row(item, open) {
  const [tone, text] = status(item);
  const title = item.title || new URL(item.url).hostname;
  const tick = h("input", { type: "checkbox", checked: ready(item) && !skipped.has(item.tabId), disabled: !ready(item), onchange: (e) => (e.target.checked ? skipped.delete(item.tabId) : skipped.add(item.tabId), foot()) });
  tick.setAttribute("aria-label", `Apply to ${title}`);
  const answers = h("details", { open }, h("summary", { textContent: "What will be sent" }), h("dl", {}, ...item.answers.flatMap(([q, a]) => [h("dt", { textContent: q || "No question shown" }), h("dd", { textContent: a })])));
  answers.dataset.tab = item.tabId;
  // Straight to that job's filled-in form, where they press Submit themselves.
  const waiting = item.status === "filled" && !item.before;
  const go = h("button", { className: waiting ? "go" : "link", type: "button", textContent: waiting ? (item.left.length ? "Answer" : "Apply") : "Open tab", onclick: async () => {
    const tab = await chrome.tabs.update(item.tabId, { active: true });
    await chrome.windows.update(tab.windowId, { focused: true });
    if (waiting) await chrome.tabs.sendMessage(item.tabId, { type: "show" }, { frameId: item.frameId }).catch(() => {});
  } });
  return h("li", {}, tick, h("div", {}, h("div", { className: "row" }, h("span", { className: "title", textContent: title }), go), h("p", { className: tone, textContent: text }), ...(item.answers.length ? [answers] : [])));
}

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

async function draw() {
  const [all, { applied = [] }] = await Promise.all([chrome.storage.session.get(null), chrome.storage.local.get("applied")]);
  items = Object.entries(all).filter(([k, item]) => k.startsWith("tab-") && item.status !== "moved").map(([k, item]) => ({ ...item, before: applied.includes(item.job), tabId: Number(k.slice(4)) }));
  drawRun(all.run);
  intro.textContent = items.length
    ? "Press Apply on a job to go to its filled-in form and send it yourself, or send all the ready ones with the button at the bottom. Keep the job tabs open until they say Applied."
    : "Nothing here yet. Press Apply on jobs on Reblet, and each one shows up here filled in.";
  const open = new Set([...list.querySelectorAll("details[open]")].map((d) => Number(d.dataset.tab)));
  list.replaceChildren(...items.map((item) => row(item, open.has(item.tabId))));
  foot();
}

apply.addEventListener("click", () => {
  const seen = chosen().map(({ tabId, answers }) => ({ tabId, answers }));
  apply.disabled = true;
  if (seen.length) chrome.runtime.sendMessage({ type: "apply-all", seen });
});
document.getElementById("details").addEventListener("click", () => (window === window.top ? chrome.runtime.sendMessage({ type: "open-details" }) : window.open("details.html", "_self")));
chrome.storage.session.onChanged.addListener(draw);
draw();
