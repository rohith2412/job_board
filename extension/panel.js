// Runs on the company's page: opens the form, fills it in, and tells background.js how it stands. The small Reblet box
// shows what's left to answer. The form is sent only when the person presses "Apply to all" on apply.html.
(() => {
  // Added again when a page reloads part of itself; once is enough.
  if (globalThis.rebletPanel) return;
  globalThis.rebletPanel = true;

  const { findForm, applyButton, fill, missing, humanCheck, asks, given, answers, hasFile, uploading, submitButton, thanked } = globalThis.rebletFill;

  const STYLE = `
    :host { all: initial; }
    ${globalThis.rebletTheme.css(":host")}
    .box { box-sizing: border-box; width: 320px; max-width: calc(100vw - 32px); padding: 18px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); box-shadow: var(--shadow); font: 16px/1.45 var(--font); }
    .fixed { position: fixed; right: 16px; bottom: 20px; z-index: 2147483647; }
    .inline { margin: 0 0 20px; }
    .top { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    .top b { flex: 1; font-size: 18px; }
    .top i { width: 12px; height: 12px; background: #4ade80; }
    .close { margin: 0 -8px 0 0; }
    p { margin: 0 0 10px; }
    ul { margin: 0 0 12px; padding: 0; list-style: none; max-height: 170px; overflow: auto; }
    li button { display: block; width: 100%; padding: 7px 0; border-bottom: 1px solid var(--line); text-align: left; }
    li button:hover { text-decoration: underline; text-underline-offset: 3px; }
    .foot { margin: 10px 0 0; font-size: 15px; }
  `;

  // Reblet's font, handed over by background.js: the company's page may not allow loading it.
  chrome.runtime.sendMessage({ type: "font" }).then((data) => {
    if (!data) return;
    const font = new FontFace("Anaheim Reblet", Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), { weight: "400 800" });
    document.fonts.add(font);
    return font.load();
  }).catch(() => {});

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
    globalThis.rebletTheme.follow(host);
    const root = host.attachShadow({ mode: "open" });
    body = h("div");
    drawn = "";
    // Inside a company's own page the form is in a tall frame, whose bottom corner can be far off screen.
    const inline = framed && form && form !== document.body;
    const close = button("close", "✕", () => ((closed = true), host.remove()));
    close.setAttribute("aria-label", "Close");
    root.append(h("style", { textContent: STYLE }), h("div", { className: `box ${inline ? "inline" : "fixed"}` }, h("div", { className: "top" }, h("i"), h("b", { textContent: "Reblet" }), close), body));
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
            say("Filled in. Only these need your answer. Next time the same question comes up, it's answered for you:"),
            h("ul", {}, ...left.map(({ el, label }) =>
              h("li", {}, button("", label.length > 70 ? `${label.slice(0, 70)}…` : label, () => {
                (el.type === "file" ? el.parentElement : el).scrollIntoView({ block: "center" });
                el.focus({ preventScroll: true });
              })),
            )),
          ]
        : [say(state?.auto && !asked.length ? "Ready. Reblet sends this one by itself." : "Ready. Nothing is sent until you say so.")]),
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
  let toAsk = []; // The same questions with their options, for the list.
  let asked = []; // Questions left to the person when the form was filled in.
  let touched = false; // They've done something on this page themselves.
  let taught = ""; // Their answers already passed on.
  let again = false; // Something new is saved that may fill more of this form.
  for (const type of ["input", "click", "keydown"]) document.addEventListener(type, (e) => e.isTrusted && (touched = true), true);
  chrome.storage.local.onChanged.addListener(({ memory, details }) => (memory || details) && (again = true));

  // Their own answers to what was left, kept for the same questions on other forms.
  async function learn(form) {
    if (!touched || !asked.length) return;
    const all = given(form, asked);
    if (!all.length || JSON.stringify(all) === taught) return;
    taught = JSON.stringify(all);
    await tell({ type: "learn", answers: all });
  }

  function unanswered(form) {
    const left = missing(form);
    if (resume && uploading(form, resume)) left.unshift({ el: form.querySelector('[role="progressbar"], input[type="file"]') ?? form, label: "Your resume hasn't attached yet" });
    const check = humanCheck();
    if (check) left.push({ el: check, label: "Show that you're a person, at the bottom of the form" });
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
      const { details, memory } = await chrome.storage.local.get(["details", "memory"]);
      if (!details?.email) return draw(form, "no-details", say("Save your details once, and forms like this get filled in for you."), button("main", "Add my details", () => tell({ type: "open-details" })));
      draw(form, "filling", say("Filling in…"));
      filledForm = form;
      failed = false;
      resume = await fill(form, details, memory).catch((e) => (console.error("[Reblet]", e), (failed = true), null));
      // Uploading takes a moment.
      for (let i = 0; resume && uploading(form, resume) && i < 20; i++) await new Promise((r) => setTimeout(r, 250));
      // Some forms redraw while they're being filled in, and lose an answer.
      if (missing(form).length) {
        await new Promise((r) => setTimeout(r, 1000));
        resume = (await fill(form, details, memory, { pickers: false }).catch(() => null)) ?? resume;
      }
      asked = missing(form).map((l) => l.label);
      toAsk = await asks(form).catch(() => []);
      again = false;
    } else if (again && !document.hasFocus()) {
      // Never while they're on this page.
      again = false;
      const { details, memory } = await chrome.storage.local.get(["details", "memory"]);
      if (details?.email) resume = (await fill(form, details, memory)) ?? resume;
    }
    await learn(form);

    const left = unanswered(form);
    const labels = left.map((l) => l.label);
    if (failed) labels.push("Something went wrong while filling in. Check every box, then send this one yourself.");
    const now = { left: labels, answers: said(form), asks: toAsk.filter((a) => labels.includes(a.label)) };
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
      learn(form);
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
