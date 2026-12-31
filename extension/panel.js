// The small Reblet box on a company's page: one button to open the form or fill it in, then what's left to answer.
(() => {
  // Added again when a page reloads part of itself; once is enough.
  if (globalThis.rebletPanel) return;
  globalThis.rebletPanel = true;

  const { findForm, applyButton, fill, missing } = globalThis.rebletFill;

  const STYLE = `
    :host { all: initial; }
    .box { box-sizing: border-box; width: 300px; max-width: calc(100vw - 32px); padding: 16px; background: #fff; color: #000; border: 2px solid #000;
      box-shadow: 0 4px 0 0 #000; font: 14px/1.45 system-ui, sans-serif; }
    .fixed { position: fixed; right: 16px; bottom: 20px; z-index: 2147483647; }
    .inline { margin: 0 0 20px; }
    .top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    b { font-size: 15px; }
    p { margin: 0 0 10px; }
    button { font: inherit; cursor: pointer; background: none; border: 0; padding: 0; color: #000; }
    button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
    .main { width: 100%; height: 42px; background: #000; color: #fff; font-weight: 600; }
    .main:disabled { opacity: .6; cursor: default; }
    .link { text-decoration: underline; }
    ul { margin: 0 0 10px; padding: 0; list-style: none; max-height: 160px; overflow: auto; }
    li button { display: block; width: 100%; padding: 5px 0; text-align: left; text-decoration: underline; }
    .foot { margin: 10px 0 0; }
  `;

  const h = (tag, props = {}, ...children) => {
    const el = Object.assign(document.createElement(tag), props);
    el.append(...children);
    return el;
  };
  // Only a real tap counts, so a script on the page can't press these to read someone's details.
  const button = (className, text, onTap) => h("button", { className, type: "button", textContent: text, onclick: (e) => e.isTrusted && onTap(e) });

  let host = null;
  let closed = false;
  // The form (or "apply" for a job's page) the box is showing for.
  let shown = null;

  // `form` is null on a job's page whose form is one press away.
  function show(form) {
    host = h("reblet-panel");
    const root = host.attachShadow({ mode: "open" });
    const body = h("div");
    // Inside a company's own page the form is in a tall frame, whose bottom corner can be far off screen.
    const framed = window !== window.top;
    const close = button("", "✕", () => ((closed = true), host.remove()));
    close.setAttribute("aria-label", "Close");
    root.append(h("style", { textContent: STYLE }), h("div", { className: `box ${framed && form !== document.body ? "inline" : "fixed"}` }, h("div", { className: "top" }, h("b", { textContent: "Reblet" }), close), body));

    const edit = () => button("link", "Edit my details", () => chrome.runtime.sendMessage("open-details"));
    const say = (text) => h("p", { textContent: text });

    async function start() {
      const { details } = await chrome.storage.local.get("details");
      if (!details?.email) {
        body.replaceChildren(say("Save your details once, then fill in forms like this with one tap."), button("main", "Add my details", () => chrome.runtime.sendMessage("open-details")));
        return;
      }
      if (!form) {
        body.replaceChildren(say("This page has an Apply button. Open the form, then I can fill it in."), button("main", "Open the form", () => applyButton()?.click()), h("p", { className: "foot" }, edit()));
        return;
      }
      const go = button("main", "Fill in this form", async () => {
        go.disabled = true;
        go.textContent = "Filling in…";
        const filled = await fill(form, details).catch((e) => (console.error("[Reblet]", e), null));
        finish(filled);
      });
      body.replaceChildren(say(`Fill in this form as ${details.firstName} ${details.lastName}.`), go, h("p", { className: "foot" }, edit()));
    }

    function finish(filled) {
      const left = missing(form);
      const done = filled === null ? "Something went wrong part way. Check every box." : filled ? `Filled in ${filled} ${filled === 1 ? "box" : "boxes"}.` : "Nothing new to fill in.";
      const items = left.map(({ el, label }) =>
        h("li", {}, button("", label.length > 70 ? `${label.slice(0, 70)}…` : label, () => {
          (el.type === "file" ? el.parentElement : el).scrollIntoView({ block: "center" });
          el.focus({ preventScroll: true });
        })),
      );
      body.replaceChildren(
        say(done),
        ...(left.length ? [say("Still needs your answer:"), h("ul", {}, ...items)] : []),
        say("Read it through, then press Submit yourself."),
        h("p", { className: "foot" }, button("link", "Check again", () => finish(0)), " · ", edit()),
      );
    }

    host.start = start;
    start();
    if (framed && form !== document.body) form.before(host);
    else document.body.append(host);
  }

  // Details saved in the other tab show up here without a reload.
  chrome.storage.onChanged.addListener((changes) => changes.details && host?.start());

  // Some companies show the form in a frame on their own page; the box goes in there instead.
  const formInFrame = () => document.querySelector('iframe[src*="greenhouse.io/embed"], iframe[src*="job_app"]');

  // The page can draw its form late, or swap to another job without a reload.
  setInterval(() => {
    if (closed) return;
    const form = findForm();
    const kind = form ?? (window === window.top && !formInFrame() && applyButton() ? "apply" : null);
    if (kind === shown && (!kind || host?.isConnected)) return;
    host?.remove();
    host = null;
    shown = kind;
    if (kind) show(form);
  }, 1000);
})();
