// Fills a job application form with the saved details. It never changes something that's already filled in, and leaves
// every question it isn't sure of to the person. It presses Submit only when panel.js passes on their "Apply to all".
(() => {
  const { matchField, matchPlace, isApply } = globalThis.rebletMatch;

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

  // Types the place and picks it from the suggestions, or clears the box when no one suggestion fits.
  async function pickPlace(el, place) {
    el.focus();
    // Chrome doesn't say a box has focus while its window is behind another one.
    if (!document.hasFocus()) el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    type(el, place.split(",")[0].trim());
    // Greenhouse opens its suggestions when a key is let go.
    el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const list = document.getElementById(el.getAttribute("aria-controls") ?? "");
      const options = [...(list?.querySelectorAll('[role="option"]') ?? [])];
      const at = matchPlace(place, options.map((o) => o.textContent));
      if (at >= 0) {
        options[at].click();
        await new Promise((r) => setTimeout(r, 50));
        return picked(el);
      }
      if (options.length) break;
    }
    type(el, "");
    el.blur();
    return false;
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

  // Gives back the name of the resume it attached, or null.
  async function fill(form, details) {
    const values = { ...details, fullName: [details.firstName, details.lastName].filter(Boolean).join(" ") };
    for (const el of fields(form)) {
      if (["file", "checkbox", "radio"].includes(el.type) || el.disabled || el instanceof HTMLSelectElement) continue;
      const key = keyOf(el);
      const value = key && values[key];
      if (!value || el.value || picked(el)) continue;
      if (!isPicker(el)) type(el, value);
      else if (key === "location") await pickPlace(el, value);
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
  function missing(form) {
    const seen = new Set();
    const out = [];
    for (const el of fields(form)) {
      const group = ["radio", "checkbox"].includes(el.type) ? el.closest("fieldset, [role=group], [role=radiogroup]") : null;
      const label = (group && (group.querySelector("legend")?.textContent || group.getAttribute("aria-label"))) || labelOf(el);
      const required = el.required || el.getAttribute("aria-required") === "true" || group?.getAttribute("aria-required") === "true" || /[*✱]\s*$/.test(label);
      const key = group ?? el;
      if (!required || seen.has(key)) continue;
      seen.add(key);
      const answered = group ? group.querySelector("input:checked") : ["radio", "checkbox"].includes(el.type) ? el.checked : el.value || picked(el);
      if (!answered) out.push({ el, label: el.type === "file" ? "Resume or other file" : label.replace(/\s*[*✱]\s*$/, "") || "A question without a name" });
    }
    return out;
  }

  const hasFile = (form, name) => fields(form).some((el) => el.type === "file" && [...el.files].some((f) => f.name === name)) || form.textContent.includes(name);

  // Some pages upload the file and drop the box. It's not there yet, or failed, while they still show an upload bar or
  // an empty resume box.
  const uploading = (form, name) => !hasFile(form, name) && Boolean(form.querySelector('[role="progressbar"]') || resumeInput(form)?.files.length === 0);

  // What the form says now, for the person to read before it's sent.
  function answers(form) {
    return fields(form).flatMap((el) => {
      const choice = ["radio", "checkbox"].includes(el.type);
      if (choice && !el.checked) return [];
      const group = choice ? el.closest("fieldset, [role=group], [role=radiogroup]") : null;
      const question = group?.querySelector("legend")?.textContent || group?.getAttribute("aria-label") || labelOf(el);
      const shown = el.closest('[class*="control"]')?.querySelector('[class*="single-value"], [class*="multi-value"]')?.textContent;
      const value = el.type === "file" ? [...el.files].map((f) => f.name).join(", ") : choice ? (group ? labelOf(el) : "Yes") : el instanceof HTMLSelectElement ? (el.value && el.selectedOptions[0]?.textContent) : el.value || shown;
      return value ? [[(el.type === "file" ? "File" : question.replace(/\s*[*✱]\s*$/, "")).slice(0, 200), value.trim().slice(0, 1000)]] : [];
    });
  }

  function submitButton(form) {
    const buttons = [...form.querySelectorAll('button, input[type="submit"]')].filter((el) => !el.disabled && el.getClientRects().length > 0);
    const says = (el) => (el.textContent || el.value).replace(/\s+/g, " ").trim();
    return buttons.find((el) => /^(submit|send)( my| your)?( application)?$/i.test(says(el))) ?? (form.tagName === "FORM" ? buttons.find((el) => el.type === "submit" && isApply(says(el))) : null) ?? null;
  }

  // The company's page says the application arrived. Only asked after sending.
  const thanked = () =>
    !findForm() && /thank(s| you) for (applying|your (application|interest|submission))|application (has been |was )?(successfully )?(submitted|received|sent)|(received|submitted) your application/i.test(document.body.innerText);

  globalThis.rebletFill = { findForm, applyButton, fill, missing, answers, hasFile, uploading, submitButton, thanked };
})();
