// Fills a job application form with the saved details. It never changes something that's already filled in, and leaves
// every question it isn't sure of to the person. It presses Submit only when panel.js passes on their "Apply to all".
(() => {
  const { matchField, matchPlace, matchOption, answerFor, memoryKey, isApply } = globalThis.rebletMatch;

  // An application asks for an email and a file; a sign-in or newsletter form doesn't. Some pages have no form tag.
  function findForm() {
    const known = document.querySelector("form#application-form, form#application_form");
    if (known) return known;
    for (const file of document.querySelectorAll('input[type="file"]')) {
      const box = file.closest("form") ?? document.body;
      if (fields(box).some((el) => el.type !== "file" && keyOf(el) === "email")) return box;
    }
    return null;
  }

  const applyButton = () => [...document.querySelectorAll("a, button")].find((el) => isApply(el.textContent) && el.getClientRects().length > 0) ?? null;

  const keyOf = (el) => matchField({ id: el.id, name: el.name, autocomplete: el.autocomplete, label: labelOf(el) });

  // Fields people see. File inputs count too: the page hides them behind its own button.
  function fields(form) {
    return [...form.querySelectorAll("input, textarea, select")].filter(
      (el) =>
        !["hidden", "submit", "button", "reset", "search"].includes(el.type) &&
        el.getAttribute("aria-hidden") !== "true" &&
        (el.type === "file" || el.getClientRects().length > 0),
    );
  }

  const firstText = (label) => [...label.childNodes].map((n) => n.textContent.trim()).find(Boolean);

  function labelOf(el) {
    const byId = (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => id && document.getElementById(id)?.textContent).filter(Boolean).join(" ");
    const label = el.labels?.[0];
    // A label around its box can hold other text too, such as suggestions. The question comes first.
    const wrapped = label?.contains(el) ? firstText(label) : label?.textContent;
    return (byId || wrapped || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim();
  }

  const CHOICE = ["radio", "checkbox"];
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  // Without the star, or the "(required) 7c8bab2d" some sites put behind it.
  const title = (q) => q.label.replace(/\s*[*✱]\s*$/, "").replace(/\s*\(required\)(\s+[0-9a-f]{6,})?\s*$/i, "");

  // The words just before a box that has no label of its own. It never looks past the box's own question.
  function near(els, form, all) {
    let node = els[0];
    while (node && node !== form && !els.every((el) => node.contains(el))) node = node.parentElement;
    for (let i = 0; node && node !== form && node !== document.body && i < 6; i++, node = node.parentElement) {
      if (all.some((el) => node.contains(el) && !els.includes(el))) return "";
      const before = node.previousElementSibling;
      if (before && !before.querySelector("input, select, textarea") && !before.matches("input, select, textarea, button")) {
        const text = clean(before.textContent);
        if (text && text.length < 900) return text;
      }
    }
    return "";
  }

  // The form as questions: boxes that answer one question together are one.
  function questions(form) {
    const all = fields(form);
    const out = [];
    const seen = new Set();
    const entry = (el) => el.closest(".ashby-application-form-field-entry, .ashby-application-form-input-radio-group")?.querySelector(".ashby-application-form-question-title");
    const add = (kind, els, label, required) => {
      const heading = entry(els[0]);
      label = clean(heading?.textContent) || clean(label) || near(els, form, all);
      out.push({ kind, els, el: els[0], label, required: required || /_required_/.test(heading?.className ?? "") || /[*✱]\s*$|\(required\)(\s+[0-9a-f]{6,})?\s*$/i.test(label) });
    };
    // Ashby's Yes and No are buttons, with a hidden box behind them.
    const pairs = [...form.querySelectorAll('[role="group"]')].filter((g) => g.querySelectorAll("button[aria-pressed]").length > 1);
    for (const el of all) {
      if (seen.has(el)) continue;
      const pair = pairs.find((g) => g.contains(el));
      if (pair) {
        for (const e of all) if (pair.contains(e)) seen.add(e);
        add("buttons", [...pair.querySelectorAll("button[aria-pressed]")], pair.getAttribute("aria-label"), false);
      } else if (CHOICE.includes(el.type)) {
        const group = el.closest("fieldset, [role=group], [role=radiogroup]");
        const inGroup = group ? all.filter((e) => group.contains(e)) : [];
        // A fieldset can also be a whole section of the form; then the shared name says what belongs together.
        const one = inGroup.length > 0 && inGroup.every((e) => e.type === el.type) && (el.type === "checkbox" || new Set(inGroup.map((e) => e.name)).size === 1);
        const els = one ? inGroup : el.name ? all.filter((e) => e.type === el.type && e.name === el.name) : [el];
        for (const e of els) seen.add(e);
        const heading = one ? clean(group.querySelector("legend")?.textContent) || group.getAttribute("aria-label") || clean(document.getElementById(group.getAttribute("aria-labelledby") ?? "")?.textContent) : "";
        const required = els.some(isRequired) || (one && group.getAttribute("aria-required") === "true");
        add("choice", els, heading || (els.length === 1 ? labelOf(el) : ""), required);
      } else {
        seen.add(el);
        add(el.type === "file" ? "file" : el instanceof HTMLSelectElement ? "select" : isPicker(el) ? "picker" : "text", [el], labelOf(el), isRequired(el));
      }
    }
    return out;
  }

  const isRequired = (el) => el.required || el.getAttribute("aria-required") === "true";

  // What's in it now, or "".
  function valueOf({ kind, el, els }) {
    if (kind === "file") return [...el.files].map((f) => f.name).join(", ");
    if (kind === "buttons") return clean(els.find((b) => b.getAttribute("aria-pressed") === "true")?.textContent);
    if (kind === "choice") return els.length === 1 ? (el.checked ? "Yes" : "") : els.filter((e) => e.checked).map(labelOf).join(", ");
    if (kind === "select") return el.value ? clean(el.selectedOptions[0]?.textContent) : "";
    return el.value || clean(el.closest('[class*="control"]')?.querySelector('[class*="single-value"], [class*="multi-value"]')?.textContent);
  }

  // The page is built with React, which only notices a value set the way typing sets it.
  function type(el, value) {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  const isPicker = (el) => el.getAttribute("role") === "combobox";
  // A picker shows its choice beside the box, which itself stays empty.
  const picked = (el) => Boolean(el.closest('[class*="control"]')?.querySelector('[class*="single-value"], [class*="multi-value"]'));

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // Opens a picker, typing `text` to narrow it down if there is any, and taps the option `choose` points at. Clears the
  // box again when none fits.
  async function pick(el, text, choose) {
    el.focus();
    // Chrome doesn't say a box has focus while its window is behind another one.
    if (!document.hasFocus()) el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    if (text) {
      type(el, text);
      // Greenhouse opens its suggestions when a key is let go.
      el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    } else (el.closest('[class*="control"]') ?? el).dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
    // Places are looked up online; a fixed list is there at once.
    for (let i = 0; i < (text ? 20 : 5); i++) {
      await wait(text ? 200 : 100);
      const list = document.getElementById(el.getAttribute("aria-controls") || el.getAttribute("aria-owns") || "") ?? (el.id === "location-input" ? el.parentElement.querySelector(".dropdown-results") : null);
      const options = [...(list?.querySelectorAll('[role="option"], .dropdown-location') ?? [])];
      const at = choose(options.map((o) => clean(o.textContent)));
      if (at >= 0) {
        // Lever takes the press, before the box loses focus; the others take the click.
        options[at].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
        options[at].click();
        await wait(50);
        return Boolean(picked(el) || el.value);
      }
      if (options.length && i > 2) break;
    }
    if (text) type(el, "");
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    el.blur();
    return false;
  }

  const pickPlace = (el, place) => pick(el, place.split(",")[0].trim(), (options) => matchPlace(place, options));

  // Puts one answer in. False when the form has no option for it.
  async function put(q, answer) {
    if (q.kind === "text") return type(q.el, answer.wants[0]), true;
    // A country, school or name kept from before can be far down a long list, so it's typed; "Yes" isn't.
    if (q.kind === "picker") return pick(q.el, answer.typed ? answer.wants[0] : "", (options) => matchOption(answer, options));
    const options = q.kind === "select" ? [...q.el.options] : q.els;
    const at = q.kind === "choice" && q.els.length === 1 ? (answer.wants[0] === "Yes" ? 0 : -1) : matchOption(answer, options.map((o) => (q.kind === "choice" ? labelOf(o) : clean(o.textContent))));
    if (at < 0) return false;
    if (q.kind === "select") {
      q.el.value = options[at].value;
      q.el.dispatchEvent(new Event("change", { bubbles: true }));
    } else options[at].click();
    return true;
  }

  function resumeInput(form) {
    const files = fields(form).filter((el) => el.type === "file");
    const says = (text) => /resume|résumé|\bcv\b|lebenslauf/i.test(text) && !/cover|autofill|auto-fill|import|parse/i.test(text);
    // The words right around the box, when it has no useful name of its own.
    const around = (el) => {
      let box = el.parentElement;
      while (box && !box.textContent.trim()) box = box.parentElement;
      return box?.textContent.slice(0, 300) ?? "";
    };
    return files.find((el) => says(`${el.id} ${el.name}`.replace(/[_-]/g, " "))) ?? files.find((el) => says(labelOf(el))) ?? files.find((el) => says(around(el)));
  }

  // Decoded by hand: the page's own security rules may refuse to fetch a data: address.
  function attach(input, resume) {
    const [head, body] = resume.data.split(",");
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    const files = new DataTransfer();
    files.items.add(new File([bytes], resume.name, { type: head.slice(5).split(";")[0] }));
    input.files = files.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // Which company's form this is, to keep answers about one company with it.
  const company = () => `${location.host}/${new URLSearchParams(location.search).get("for") ?? location.pathname.split("/")[1] ?? ""}`;
  const keyFor = (q) => (q.label ? memoryKey(title(q), company()) : null);

  // Gives back the name of the resume it attached, or null. `memory` holds their own answers from earlier forms.
  // `pickers: false` leaves out the slow boxes, for a second look at the others.
  async function fill(form, details, memory = {}, { pickers = true } = {}) {
    const place = (details.location ?? "").split(",").map((p) => p.trim());
    const values = {
      ...details, fullName: [details.firstName, details.lastName].filter(Boolean).join(" "),
      city: place[0], country: place.length > 1 ? place.at(-1) : "", region: place.length > 2 ? place[1] : "",
    };
    for (const q of questions(form)) {
      if (q.kind === "file" || q.el.disabled || valueOf(q) || (q.kind === "picker" && !pickers)) continue;
      const key = ["choice", "buttons"].includes(q.kind) ? null : matchField({ id: q.el.id, name: q.el.name, autocomplete: q.el.autocomplete, label: title(q) });
      const value = key && values[key];
      if (value) {
        if (key === "location" || (key === "city" && q.kind === "picker")) {
          // Lever's box suggests places too, but takes what's typed as well.
          if (q.kind === "picker") await pickPlace(q.el, details.location);
          else if (q.el.id !== "location-input" || !(await pickPlace(q.el, details.location))) type(q.el, value);
        } else await put(q, { wants: [value], exact: true, typed: true });
        continue;
      }
      // Anything else only when the form insists on it.
      if (!q.required) continue;
      const kept = memory[keyFor(q)];
      // The form itself says what to put when they have none.
      if (!kept && key && q.kind === "text" && /\benter n\/?a\b/i.test(q.label)) type(q.el, "N/A");
      if (!kept && key) continue;
      const answer = kept ? { wants: [kept], exact: true, typed: !/^(yes|no)\b/i.test(kept) } : answerFor(title(q), details);
      if (answer) await put(q, answer);
    }
    const input = resumeInput(form);
    if (input && !input.disabled && !input.files.length && details.resume) {
      attach(input, details.resume);
      return details.resume.name;
    }
    return null;
  }

  // Required questions still without an answer, for the panel to list. Ones switched off count too: Greenhouse does that
  // to the city box when its suggestions fail.
  const missing = (form) =>
    questions(form).filter((q) => q.required && !valueOf(q)).map((q) => ({ el: q.el, label: q.kind === "file" ? "Resume or other file" : title(q) || "A question without a name" }));

  // A "prove you're human" box that hasn't been ticked. Only the person can do that one.
  function humanCheck() {
    for (const frame of document.querySelectorAll('iframe[src*="hcaptcha.com"], iframe[src*="/recaptcha/"], iframe[src*="challenges.cloudflare.com"]')) {
      if (/size=invisible|frame=challenge|\/bframe/.test(frame.src) || frame.getBoundingClientRect().height < 40) continue;
      const box = frame.closest(".h-captcha, .g-recaptcha, .cf-turnstile") ?? frame.parentElement;
      if (!box.querySelector('[name="h-captcha-response"], [name="g-recaptcha-response"], [name="cf-turnstile-response"]')?.value) return frame;
    }
    return null;
  }

  // What's left, with the options there are, so the list can ask it once for every job. Ones not to be kept aren't in it.
  async function asks(form) {
    const out = [];
    for (const q of questions(form)) {
      const key = q.required && q.kind !== "file" && !q.el.disabled && !valueOf(q) ? keyFor(q) : null;
      if (!key) continue;
      let options = null;
      if (q.kind === "buttons") options = q.els.map((b) => clean(b.textContent));
      if (q.kind === "choice") options = q.els.length === 1 ? ["Yes"] : q.els.map(labelOf);
      if (q.kind === "select") options = [...q.el.options].filter((o) => o.value).map((o) => clean(o.textContent));
      if (q.kind === "picker") await pick(q.el, "", (all) => ((options = all.length ? all : options), -1));
      // A list this long is easier typed.
      out.push({ key, label: title(q), options: options?.length && options.length <= 60 ? options : null });
    }
    return out;
  }

  // The answers the person gave here to `asked`, the questions left to them, to use on other forms. One they're still
  // typing waits.
  function given(form, asked) {
    return questions(form).flatMap((q) => {
      const key = asked.includes(title(q)) && q.kind !== "file" && q.el.tagName !== "TEXTAREA" && !(["text", "picker"].includes(q.kind) && q.el === document.activeElement) ? keyFor(q) : null;
      const value = key && valueOf(q);
      // Several ticks at once can't be given back as one answer.
      if (!value || value.length > 120 || (q.kind === "choice" && q.els.filter((e) => e.checked).length > 1)) return [];
      return [[key, value]];
    });
  }

  const hasFile = (form, name) => fields(form).some((el) => el.type === "file" && [...el.files].some((f) => f.name === name)) || form.textContent.includes(name);

  // Some pages upload the file and drop the box. It's not there yet, or failed, while they still show an upload bar or
  // an empty resume box.
  const uploading = (form, name) => !hasFile(form, name) && Boolean(form.querySelector('[role="progressbar"]') || resumeInput(form)?.files.length === 0);

  // What the form says now, for the person to read before it's sent.
  const answers = (form) =>
    questions(form).flatMap((q) => {
      const value = valueOf(q);
      return value ? [[(q.kind === "file" ? "File" : title(q)).slice(0, 200), value.trim().slice(0, 1000)]] : [];
    });

  function submitButton(form) {
    const buttons = [...form.querySelectorAll('button, input[type="submit"]')].filter((el) => !el.disabled && el.getClientRects().length > 0);
    const says = (el) => (el.textContent || el.value).replace(/\s+/g, " ").trim();
    return buttons.find((el) => /^(submit|send)( my| your)?( application)?$/i.test(says(el))) ?? (form.tagName === "FORM" ? buttons.find((el) => el.type === "submit" && isApply(says(el))) : null) ?? null;
  }

  // The company's page says the application arrived. Only asked after sending.
  const thanked = () =>
    !findForm() && /thank(s| you) for (applying|your (application|interest|submission))|application (has been |was )?(successfully )?(submitted|received|sent)|(received|submitted) your application/i.test(document.body.innerText);

  globalThis.rebletFill = { findForm, applyButton, fill, missing, humanCheck, asks, given, answers, hasFile, uploading, submitButton, thanked };
})();
