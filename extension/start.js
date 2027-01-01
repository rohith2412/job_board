// The box on Reblet's job lists: pick a field and a number, press Start, and background.js applies to the jobs in the
// list one after another. Pressing Start is the person's permission to send them.
(() => {
  const STYLE = `
    :host { all: initial; }
    .box { position: fixed; right: 16px; bottom: 96px; z-index: 2147483000; box-sizing: border-box; width: 320px; max-width: calc(100vw - 32px); max-height: calc(100vh - 120px); overflow: auto;
      padding: 18px; background: #fff; color: #000; border: 2px solid #000; box-shadow: 0 4px 0 0 #000; font: 14px/1.45 system-ui, sans-serif; }
    .top { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; }
    b { font-size: 17px; line-height: 1.25; }
    p { margin: 0 0 12px; }
    button, select { font: inherit; color: #000; }
    button { cursor: pointer; background: none; border: 0; padding: 0; }
    button:focus-visible, select:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .main { width: 100%; height: 46px; background: #000; color: #fff; font-weight: 600; font-size: 15px; }
    .main:disabled { opacity: .6; cursor: default; }
    .link { text-decoration: underline; }
    .name { font-weight: 600; margin-bottom: 6px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .chips button { padding: 5px 9px; background: #f0f0f0; font-size: 13px; }
    .chips button[aria-pressed="true"] { background: #000; color: #fff; }
    label { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; font-weight: 600; }
    select { padding: 5px 8px; border: 1px solid #000; background: #fff; }
    .small { font-size: 12.5px; color: #444; }
    .foot { margin: 12px 0 0; }
    .back { margin-bottom: 8px; }
    .wide { width: 420px; }
    iframe { display: block; width: 100%; height: min(560px, calc(100vh - 220px)); border: 0; background: #fff; }
    .tab { position: fixed; right: 16px; bottom: 96px; z-index: 2147483000; padding: 10px 14px; background: #fff; border: 2px solid #000; box-shadow: 0 3px 0 0 #000; font: 600 14px system-ui, sans-serif; }
  `;
  const h = (tag, props = {}, ...children) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...children);
    return el;
  };
  // Only a real press counts: nothing on the page can start this for them.
  const button = (className, text, onTap) => h("button", { className, type: "button", textContent: text, onclick: (e) => e.isTrusted && onTap(e) });
  const tell = (message) => chrome.runtime.sendMessage(message).catch(() => null);
  const say = (text, className = "") => h("p", { textContent: text, className });

  // The jobs in a list that are applied to on a company's own page. Each row has two Apply links, for phones and wide screens.
  function jobsIn(doc) {
    const jobs = new Map();
    for (const a of doc.querySelectorAll('main li a[target="_blank"][aria-label^="Apply: "]')) {
      if (!a.href.startsWith("https://")) continue;
      const [, title, company] = a.getAttribute("aria-label").match(/^Apply: (.*) at (.*?)$/s) ?? [];
      jobs.set(a.href, { url: a.href, title: title ?? "", company: company ?? "" });
    }
    return [...jobs.values()];
  }
  function nextIn(doc) {
    const link = [...doc.querySelectorAll('nav[aria-label="Pages"] a')].find((a) => a.textContent.startsWith("Next"));
    return link ? new URL(link.getAttribute("href"), location.href).href : null;
  }

  // background.js asks for the list's next page when it runs out of jobs.
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.type !== "more") return;
    fetch(message.url, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const base = doc.createElement("base");
        base.href = location.origin;
        doc.head.prepend(base);
        reply({ jobs: jobsIn(doc), next: nextIn(doc) });
      })
      .catch(() => reply(null));
    return true;
  });

  const roles = () => [...document.querySelectorAll('[role="group"][aria-label="Roles"] button')];
  let host = null;
  let root = null;
  let small = false;
  let limit = 10;
  let note = "";
  let view = "start"; // or "details" or "list", which are the extension's own pages in a frame, out of this page's reach.
  let drawn = "";

  async function start(e) {
    e.target.disabled = true;
    note = "";
    const jobs = jobsIn(document);
    const session = await fetch("/api/auth/session").then((r) => r.json()).catch(() => null);
    if (!session?.user) note = "Sign in to Reblet first.";
    else if (!jobs.length) note = "No jobs in this list to apply to. Pick another field.";
    else if (!(await tell({ type: "run-start", jobs, next: nextIn(document), limit }))) note = "Couldn't start. Reload this page and try again.";
    drawn = "";
    draw();
  }

  async function draw() {
    const listed = jobsIn(document).length > 0 || roles().length > 0;
    if (!listed) {
      host?.remove();
      host = null;
      return;
    }
    const [{ details }, run] = await Promise.all([chrome.storage.local.get("details"), tell({ type: "run" })]);
    const chosen = roles().map((r) => [r.textContent, r.getAttribute("aria-pressed") === "true"]);
    const going = run?.status === "running";
    const needed = !details?.email || !details.resume;
    const shown = needed && !going ? "details" : view;
    // A frame is left alone while it's open, or what they typed in it would go.
    const key = !small && shown !== "start" ? `frame ${shown} ${needed}` : JSON.stringify([small, limit, note, chosen, run, Boolean(details?.email), Boolean(details?.resume)]);
    if (host?.isConnected && key === drawn) return;
    drawn = key;
    if (!host?.isConnected) {
      host = h("reblet-start");
      root = host.attachShadow({ mode: "open" });
      document.body.append(host);
    }
    const set = (...parts) => root.replaceChildren(h("style", { textContent: STYLE }), ...parts);
    const redraw = () => ((drawn = ""), draw());
    if (small) return set(button("tab", going ? `Applying: ${run.sent} of ${run.limit} sent` : "Apply for me", () => ((small = false), redraw())));

    const hide = button("", "✕", () => ((small = true), redraw()));
    hide.setAttribute("aria-label", "Make smaller");
    const top = (title) => h("div", { className: "top" }, h("b", { textContent: title }), hide);
    const go = (to) => () => ((view = to), redraw());
    if (shown !== "start") {
      const frame = h("iframe", { src: chrome.runtime.getURL(shown === "list" ? "apply.html" : "details.html"), title: shown === "list" ? "Your applications" : "Your details" });
      return set(h("div", { className: "box wide" }, top(needed ? "Let Reblet apply for you" : ""), ...(needed ? [] : [button("link back", "← Back", go("start"))]), frame));
    }
    const list = () => button("link", "See all my applications", go("list"));
    const counts = () => `${run.sent} of ${run.limit} sent. ${run.needs} need you, ${run.skipped} skipped.`;

    if (going) return set(h("div", { className: "box" }, top("Applying for you"), say(counts()), ...(run.now ? [say(`Now: ${run.now}`)] : []), button("main", "Stop", () => tell({ type: "run-stop" })), h("p", { className: "foot" }, list())));

    const number = h("select", { onchange: (e) => ((limit = Number(e.target.value)), redraw()) }, ...[5, 10, 25, 50].map((n) => h("option", { value: n, textContent: `${n} jobs`, selected: n === limit })));
    set(
      h("div", { className: "box" },
        top("Let Reblet apply for you"),
        ...(run ? [say(`${run.why} ${counts()}`)] : []),
        ...(chosen.length ? [say("I'm interested in", "name"), h("div", { className: "chips" }, ...roles().map((r) => {
          const chip = button("", r.textContent, () => r.click());
          chip.setAttribute("aria-pressed", r.getAttribute("aria-pressed"));
          return chip;
        }))] : []),
        h("label", {}, "Apply to", number),
        ...(note ? [say(note)] : []),
        button("main", "Start applying", start),
        h("p", { className: "foot" }, button("link", "Edit my details", go("details")), " · ", list()),
        say(`When you press Start, Reblet sends your details and resume to up to ${limit} companies in this list, without showing you each one first. Jobs with questions it can't answer are left for you. You can stop anytime.`, "small foot"),
      ),
    );
  }
  // Saved: on to picking the jobs.
  chrome.storage.local.onChanged.addListener(({ details }) => {
    if (!details?.newValue || details.newValue.savedAt === details.oldValue?.savedAt) return;
    view = "start";
    drawn = "";
    draw();
  });
  draw();
  setInterval(draw, 1000);
})();
