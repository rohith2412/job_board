// Runs on the company's page: opens the form, fills it in, and tells background.js how it stands. The small Reblet box
// shows what's left to answer. The form is sent only when the person presses "Apply to all" on apply.html.
(() => {
  // Added again when a page reloads part of itself; once is enough.
  if (globalThis.rebletPanel) return;
  globalThis.rebletPanel = true;

  const { findForm, applyButton, fill, missing, answers, hasFile, uploading, submitButton, thanked } = globalThis.rebletFill;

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

  const say = (text) => h("p", { textContent: text });
  const tell = (message) => chrome.runtime.sendMessage(message).catch(() => null);
  const framed = window !== window.top;

  let host = null;
  let body = null;
  let closed = false;
  let drawn = "";

  function box(form) {
    if (closed || host?.isConnected) return;
    host = h("reblet-panel");
    const root = host.attachShadow({ mode: "open" });
    body = h("div");
    drawn = "";
    // Inside a company's own page the form is in a tall frame, whose bottom corner can be far off screen.
    const inline = framed && form && form !== document.body;
    const close = button("", "✕", () => ((closed = true), host.remove()));
    close.setAttribute("aria-label", "Close");
    root.append(h("style", { textContent: STYLE }), h("div", { className: `box ${inline ? "inline" : "fixed"}` }, h("div", { className: "top" }, h("b", { textContent: "Reblet" }), close), body));
    if (inline) form.before(host);
    else document.body.append(host);
  }

  // Redrawn only when it would say something else, so a button isn't swapped out under someone's finger.
  function draw(form, key, ...parts) {
    box(form);
    if (closed || drawn === key) return;
    drawn = key;
    body.replaceChildren(...parts);
  }

  const list = () => button("main", "See all my applications", () => tell({ type: "open-list" }));
  const edit = () => h("p", { className: "foot" }, button("link", "Edit my details", () => tell({ type: "open-details" })));

  function drawFilled(form, left) {
    draw(
      form,
      JSON.stringify(left.map((l) => l.label)),
      ...(left.length
        ? [
            say("Filled in. These still need your answer:"),
            h("ul", {}, ...left.map(({ el, label }) =>
              h("li", {}, button("", label.length > 70 ? `${label.slice(0, 70)}…` : label, () => {
                (el.type === "file" ? el.parentElement : el).scrollIntoView({ block: "center" });
                el.focus({ preventScroll: true });
              })),
            )),
          ]
        : [say(state?.auto ? "Ready. Reblet sends this one by itself." : "Ready. Nothing is sent until you say so.")]),
      list(),
      edit(),
    );
  }

  let state = null; // What background.js knows about this tab.
  let filledForm = null;
  let failed = false;
  let resume = null; // The name of the resume attached here.
  let opened = false;
  let reported = "";

  function unanswered(form) {
    const left = missing(form);
    if (resume && uploading(form, resume)) left.unshift({ el: form.querySelector('[role="progressbar"], input[type="file"]') ?? form, label: "Your resume hasn't attached yet" });
    return left;
  }

  function said(form) {
    const all = answers(form);
    if (!resume || uploading(form, resume) || all.some(([question]) => question === "File")) return all;
    return [["File", hasFile(form, resume) ? resume : "Attached. Open the tab to see which file."], ...all];
  }

  async function tick() {
    state ??= await tell({ type: "state" });
    if (!state) return;

    // Sent: only look for the company's answer. Never fill in or send again.
    if (state.sentAt) {
      if (state.status === "sent") return;
      if (thanked()) {
        state.status = "sent";
        await tell({ type: "result", status: "sent" });
        draw(null, "sent", say("Applied."), list());
      } else if (state.status === "sending" && Date.now() - state.sentAt > 25_000 && (findForm() || !framed)) {
        state.status = "check";
        await tell({ type: "result", status: "check" });
        draw(findForm(), "check", say("I pressed Submit but can't tell if it went through. Look at this page: it may need something from you."), list());
      }
      return;
    }

    const form = findForm();
    if (!form) {
      if (framed || formInFrame() || opened) return;
      const apply = applyButton();
      if (!apply) return;
      opened = true;
      // background.js counts these, so two pages can't send each other round in circles.
      if (await tell({ type: "may-open" })) apply.click();
      return;
    }

    if (form !== filledForm) {
      const { details } = await chrome.storage.local.get("details");
      if (!details?.email) return draw(form, "no-details", say("Save your details once, and forms like this get filled in for you."), button("main", "Add my details", () => tell({ type: "open-details" })));
      draw(form, "filling", say("Filling in…"));
      filledForm = form;
      failed = false;
      resume = await fill(form, details).catch((e) => (console.error("[Reblet]", e), (failed = true), null));
      // Uploading takes a moment.
      for (let i = 0; resume && uploading(form, resume) && i < 20; i++) await new Promise((r) => setTimeout(r, 250));
    }

    const left = unanswered(form);
    const labels = left.map((l) => l.label);
    if (failed) labels.push("Something went wrong while filling in. Check every box, then send this one yourself.");
    const now = { left: labels, answers: said(form) };
    if (JSON.stringify(now) !== reported) {
      reported = JSON.stringify(now);
      await tell({ type: "filled", ...now });
    }
    drawFilled(form, left);
  }

  // The person pressed "Apply to all" on the list. Checked again here, because the page may have changed since.
  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    // They pressed Apply on one job in the list: bring them to what's left to answer, or to the form's own button.
    if (message?.type === "show") {
      const form = findForm();
      const at = form && (unanswered(form)[0]?.el ?? submitButton(form));
      (at?.type === "file" ? at.parentElement : at)?.scrollIntoView({ block: "center" });
      at?.focus({ preventScroll: true });
      return;
    }
    if (message?.type !== "submit") return;
    const form = findForm();
    const submit = form && submitButton(form);
    if (!state || state.sentAt || failed || form !== filledForm || !submit || unanswered(form).length || JSON.stringify(said(form)) !== JSON.stringify(message.answers)) return reply(false);
    state = { ...state, status: "sending", sentAt: Date.now() };
    draw(form, "sending", say("Sending…"));
    reply(true);
    submit.click();
  });

  // They pressed the form's own Submit: the list should say so, and never send it a second time.
  document.addEventListener(
    "click",
    (e) => {
      const form = findForm();
      if (!e.isTrusted || !state || state.sentAt || !form || form !== filledForm || missing(form).length || !submitButton(form)?.contains(e.target)) return;
      state = { ...state, status: "sending", sentAt: Date.now() };
      tell({ type: "sent-by-hand" });
    },
    true,
  );

  // Some companies show the form in a frame on their own page; the work happens in there instead.
  const formInFrame = () => document.querySelector('iframe[src*="greenhouse.io/embed"], iframe[src*="job_app"]');

  // The page can draw its form late, or swap to another job without a reload. One look at a time.
  let busy = false;
  setInterval(async () => {
    if (busy) return;
    busy = true;
    await tick().catch((e) => console.error("[Reblet]", e));
    busy = false;
  }, 1000);
})();
