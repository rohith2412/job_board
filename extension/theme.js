// Reblet's look, shared by the extension's pages and its boxes: Anaheim, sharp corners, black on white or the reverse.
// Light or dark follows what Reblet itself last showed (start.js notes it), or the device until then.
(() => {
  const LIGHT = "--bg:#fff; --ink:#111827; --soft:#6b7280; --line:#e5e7eb; --edge:#111827; --fill:#111827; --on:#fff; --chip:#f3f4f6; --good:#15803d; --warn:#b45309; --bad:#dc2626; --shadow:0 24px 60px -20px rgba(0,0,0,.35); color-scheme:light;";
  const DARK = "--bg:#1a1a1d; --ink:#f4f4f5; --soft:#a1a1aa; --line:rgba(255,255,255,.1); --edge:rgba(255,255,255,.4); --fill:#fff; --on:#000; --chip:rgba(255,255,255,.07); --good:#4ade80; --warn:#fbbf24; --bad:#f87171; --shadow:0 24px 60px -20px rgba(0,0,0,.9); color-scheme:dark;";

  // `root` is where the colors live: ":host" in a box, ":root" on a page.
  const css = (root) => {
    const dark = root === ":host" ? ":host([data-theme=dark])" : ":root[data-theme=dark]";
    return `
      ${root} { ${LIGHT} --font: "Anaheim Reblet", var(--font-anaheim, "Anaheim"), system-ui, sans-serif; }
      ${dark} { ${DARK} }
      button, select, input { font: inherit; color: inherit; border-radius: 0; }
      button { cursor: pointer; background: none; border: 0; padding: 0; }
      :focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
      .main { width: 100%; height: 48px; border: 1px solid var(--fill); background: var(--fill); color: var(--on); font-weight: 600; transition: opacity .15s; }
      .main:hover { opacity: .9; }
      .main:disabled { opacity: .4; cursor: default; }
      .link { color: var(--soft); text-decoration: underline; text-underline-offset: 3px; }
      .link:hover { color: var(--ink); }
      .close { display: flex; width: 32px; height: 32px; margin: -6px -8px 0 0; align-items: center; justify-content: center; flex: none; color: var(--soft); }
      .close:hover { color: var(--ink); }
      .heading { margin: 0; color: var(--soft); font-size: 13px; font-weight: 600; letter-spacing: .03em; text-transform: uppercase; }
    `;
  };

  async function follow(el) {
    const show = (theme) => (el.dataset.theme = theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    show();
    chrome.storage.local.onChanged.addListener(({ theme }) => theme && show(theme.newValue));
    show((await chrome.storage.local.get("theme")).theme);
  }

  globalThis.rebletTheme = { css, follow };

  // On the extension's own pages it dresses the page itself.
  if (location.protocol === "chrome-extension:") {
    const style = document.createElement("style");
    style.textContent = `
      @font-face { font-family: "Anaheim Reblet"; font-weight: 400 800; src: url(fonts/anaheim-ext.woff2); }
      @font-face { font-family: "Anaheim Reblet"; font-weight: 400 800; src: url(fonts/anaheim.woff2); unicode-range: U+0-FF, U+131, U+152-153, U+2000-206F, U+20AC, U+2122, U+2190-2193, U+2212; }
      ${css(":root")}
      body { margin: 0; background: var(--bg); color: var(--ink); font: 17px/1.45 var(--font); }
      h1 { margin: 0 0 8px; font-size: 28px; line-height: 1.2; letter-spacing: -.01em; }
    `;
    document.head.prepend(style);
    follow(document.documentElement);
  }
})();
