// The box on Reblet's job lists: pick a field and a number, press Start, and background.js applies to the jobs in the
// list one after another. Pressing Start is the person's permission to send them.
(() => {
  const STYLE = `
    :host { all: initial; }
    ${globalThis.rebletTheme.css(":host")}
    /* On the left, over the filters: the jobs' own Apply buttons and the site's notices are on the right. */
    .box, .tab { position: fixed; left: 16px; bottom: 16px; z-index: 55; box-sizing: border-box; border: 1px solid var(--line); background: var(--bg); color: var(--ink); box-shadow: var(--shadow); font: 16px/1.45 var(--font); }
    .box { width: 360px; max-width: calc(100vw - 24px); max-height: calc(100vh - 32px); overflow: auto; padding: 20px; }
    .wide { width: 440px; }
    .tab { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 18px 0 11px; border-color: var(--fill); background: var(--fill); color: var(--on); font-weight: 600; transition: opacity .15s; }
    .tab:hover { opacity: .9; }
    .top { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
    .top b { flex: 1; font-size: 20px; line-height: 1.3; }
    img { width: 26px; height: 26px; flex: none; }
    p { margin: 0 0 12px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 18px; }
    .chips button { padding: 6px 10px; background: var(--chip); font-size: 15px; font-weight: 500; }
    .chips button[aria-pressed="true"] { background: var(--fill); color: var(--on); }
    .chips .many { flex: 1; height: 40px; border: 1px solid var(--line); background: none; }
    .chips .many[aria-pressed="true"] { border-color: var(--fill); }
    .status { font-weight: 600; }
    a.main { display: flex; align-items: center; justify-content: center; box-sizing: border-box; text-decoration: none; }
    .offer { margin-top: 14px; padding: 14px; border: 1px solid var(--edge); background: var(--chip); }
    .offer b { font-size: 17px; }
    .offer p { margin: 4px 0 12px; font-size: 15px; }
    .note { color: var(--warn); font-weight: 600; }
    .small { font-size: 14px; color: var(--soft); }
    .foot { margin: 12px 0 0; font-size: 15px; }
    .back { margin-bottom: 10px; font-size: 15px; }
    .bar { height: 4px; margin-bottom: 14px; background: var(--chip); }
    .bar div { height: 100%; background: #4ade80; transition: width .3s; }
    iframe { display: block; width: 100%; height: min(540px, calc(100vh - 150px)); border: 0; }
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
  let looked = false; // Whether the plan was asked for since this page opened.
  let noted = ""; // Reblet's light or dark, as last noted for the other pages.

  async function start(e) {
    e.target.disabled = true;
    note = "";
    const jobs = jobsIn(document);
    if (!jobs.length) note = "No jobs in this list to apply to. Pick another field.";
    else {
      const run = await tell({ type: "run-start", jobs, next: nextIn(document), limit });
      note = run ? (run.refused ?? "") : "Couldn't start. Reload this page and try again.";
    }
    drawn = "";
    draw();
  }

  // Straight to Google, and back to this page.
  async function signIn(e) {
    e.target.disabled = true;
    const token = await fetch("/api/auth/csrf").then((r) => r.json()).catch(() => null);
    if (!token?.csrfToken) return void (e.target.disabled = false);
    const form = h("form", { method: "POST", action: "/api/auth/signin/google", hidden: true }, ...Object.entries({ csrfToken: token.csrfToken, callbackUrl: location.href }).map(([name, value]) => h("input", { type: "hidden", name, value })));
    document.body.append(form);
    form.submit();
  }

  async function draw() {
    const listed = jobsIn(document).length > 0 || roles().length > 0;
    if (!listed) {
      host?.remove();
      host = null;
      return;
    }
    const theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    if (theme !== noted) chrome.storage.local.set({ theme: (noted = theme) });
    const [{ details }, run, plan] = await Promise.all([chrome.storage.local.get("details"), tell({ type: "run" }), tell({ type: "plan", fresh: !looked })]);
    looked = true;
    const chosen = roles().map((r) => [r.textContent, r.getAttribute("aria-pressed") === "true"]);
    const going = run?.status === "running";
    // Without these nearly every form gets stuck. `asked` says they've seen the common questions.
    const needed = !details?.email || !details.resume || !details.phone || !details.location || !details.asked;
    const shown = needed && !going ? "details" : view;
    // A frame is left alone while it's open, or what they typed in it would go.
    const key = !small && shown !== "start" ? `frame ${shown} ${needed}` : JSON.stringify([small, limit, note, chosen, run, Boolean(details?.email), Boolean(details?.resume), details?.savedAt, plan]);
    if (host?.isConnected && key === drawn) return;
    drawn = key;
    if (!host?.isConnected) {
      host = h("reblet-start");
      globalThis.rebletTheme.follow(host);
      root = host.attachShadow({ mode: "open" });
      document.body.append(host);
    }
    const set = (...parts) => root.replaceChildren(h("style", { textContent: STYLE }), ...parts);
    const redraw = () => ((drawn = ""), draw());
    const logo = () => h("img", { src: chrome.runtime.getURL("icon.png"), alt: "" });
    if (small) {
      const tab = button("tab", "", () => ((small = false), redraw()));
      tab.append(logo(), going ? `Applying: ${run.sent} of ${run.limit} sent` : "Apply for me");
      return set(tab);
    }

    const hide = button("close", "✕", () => ((small = true), redraw()));
    hide.setAttribute("aria-label", "Make smaller");
    const top = (title) => h("div", { className: "top" }, logo(), h("b", { textContent: title }), hide);
    const go = (to) => () => ((view = to), redraw());
    if (shown !== "start") {
      const frame = h("iframe", { src: chrome.runtime.getURL(shown === "list" ? "apply.html" : "details.html"), title: shown === "list" ? "Your applications" : "Your details" });
      return set(h("div", { className: "box wide" }, top(needed ? "Let Reblet apply for you" : shown === "list" ? "Applications" : "Details"), ...(needed ? [] : [button("link back", "← Back", go("start"))]), frame));
    }
    const list = () => button("link", "See all my applications", go("list"));
    const bar = () => {
      const done = h("div");
      done.style.width = `${Math.round((run.sent / run.limit) * 100)}%`;
      return h("div", { className: "bar" }, done);
    };
    const counts = () => `${run.sent} of ${run.limit} sent. ${run.needs} need you, ${run.skipped} skipped.`;

    if (going) return set(h("div", { className: "box" }, top("Applying for you"), bar(), say(counts()), ...(run.now ? [say(`Now: ${run.now}`)] : []), button("main", "Stop", () => tell({ type: "run-stop" })), h("p", { className: "foot" }, list())));

    const gaps = [["linkedin", "LinkedIn"], ["work", "countries you can work in"], ["sponsor", "visa sponsorship"]].filter(([k]) => !details[k]).map(([, name]) => name);
    const premium = plan?.tier === "premium";
    const used = plan?.google && !plan.left;
    const more = plan && new Date(plan.resetsAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const status = !plan ? "Auto apply isn't answering right now. Try again in a minute."
      : !plan.google ? (plan.signedIn ? "Auto apply works with a Google account. Sign in with Google to get your free applications." : "Sign in with Google to get your free applications.")
      : premium ? (used ? `That's all for today. More after ${more}.` : `Premium: ${plan.left} left today, ${plan.monthLeft.toLocaleString()} this month.`)
      : used ? `You've used today's free applications. More after ${more}.` : `Free: ${plan.left} left today.`;
    // For anyone without Premium, once it's on sale.
    const offer = plan?.google && !premium && plan.onSale && h("div", { className: "offer" },
      h("b", { textContent: plan.unpaid ? "Your last payment didn't go through" : used ? "Keep applying with Premium" : "Want it to apply to more?" }),
      say(plan.unpaid ? "Update your card and Premium turns on again." : `Premium sends up to 1,000 applications a month, for ${plan.prices}. Cancel anytime.`),
      h("a", { className: "main", href: "/auto-apply", textContent: plan.unpaid ? "Update card" : "Go Premium" }),
    );
    const number = h("div", { className: "chips" }, ...[5, 10, 25, 50].map((n) => {
      const pick = button("many", String(n), () => ((limit = n), redraw()));
      pick.setAttribute("aria-pressed", String(n === limit));
      pick.setAttribute("aria-label", `${n} jobs`);
      return pick;
    }));
    set(
      h("div", { className: "box" },
        top("Let Reblet apply for you"),
        ...(run ? [say(`${run.why} ${counts()}`)] : []),
        ...(chosen.length ? [say("I'm interested in", "heading"), h("div", { className: "chips" }, ...roles().map((r) => {
          const chip = button("", r.textContent, () => r.click());
          chip.setAttribute("aria-pressed", r.getAttribute("aria-pressed"));
          return chip;
        }))] : []),
        ...(premium && !used ? [say("How many jobs", "heading"), number] : []),
        say(status, "status"),
        ...(gaps.length ? [h("p", { className: "small" }, h("span", { className: "note", textContent: `Empty in your details: ${gaps.join(", ")}. ` }), "Jobs that ask for these will wait for you. ", button("link", "Fill them in", go("details")))] : []),
        ...(note ? [say(note, "note")] : []),
        ...(plan && !plan.google ? [button("main", "Continue with Google", signIn)] : plan && !used ? [button("main", "Start applying", start)] : []),
        ...(offer ? [offer] : []),
        h("p", { className: "foot" }, button("link", "Edit my details", go("details")), " · ", list()),
        ...(plan?.google && !used ? [say(`When you press Start, Reblet sends your details and resume to up to ${premium ? Math.min(limit, plan.left) : plan.left} companies in this list, without showing you each one first. Jobs with questions it can't answer are put aside for you, and it carries on. You can stop anytime.`, "small foot")] : []),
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
