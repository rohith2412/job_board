// Where people upload their resume and check the details read from it: a page of its own, and inside the box on Reblet's
// job lists. Everything stays in this browser's storage for the extension.
import { readResume } from "./read-file.js";
import { findDetails, fullPlace } from "./resume.js";

if (window !== window.top) document.documentElement.classList.add("framed");
const form = document.getElementById("form");
const message = document.getElementById("message");
const resumeName = document.getElementById("resume-name");
const RESUME_HINT = resumeName.textContent;
const MAX_RESUME = 5 * 1024 * 1024;
const TEXT = ["firstName", "lastName", "preferredName", "email", "phone", "location", "linkedin", "github", "website", "work", "sponsor", "start", "salary", "employer", "pronouns", "school", "degree", "discipline", "address", "postal"];
let resume = null;
let warned = ""; // What they were told is still empty, so a second Save goes through.

const fields = document.getElementById("fields");
const byHand = document.getElementById("by-hand");
function showFields() {
  fields.hidden = false;
  byHand.hidden = true;
}
byHand.addEventListener("click", showFields);

// What a resume says goes into the empty boxes only, so nothing they typed is lost.
form.elements.resume.addEventListener("change", async () => {
  const file = form.elements.resume.files[0];
  if (!file) return;
  if (file.size > MAX_RESUME) return void (message.textContent = "The resume has to be under 5 MB.");
  message.textContent = "Reading your resume…";
  let found = {};
  try {
    const { lines, links } = await readResume(file);
    found = findDetails(lines, links);
  } catch (err) {
    console.error("[Reblet]", err);
  }
  if (form.elements.resume.files[0] !== file) return; // They picked another in the meantime.
  for (const [key, value] of Object.entries(found)) if (!form.elements[key].value) form.elements[key].value = value;
  showFields();
  message.textContent = Object.keys(found).length ? "Check these, add what's missing, then press Save." : "Couldn't read details from this file. Fill them in, then press Save.";
});

const showResume = () => (resumeName.textContent = resume ? `Saved: ${resume.name}. Choose a file to replace it.` : RESUME_HINT);

const readFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: file.name, data: reader.result });
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

chrome.storage.local.get("details").then(({ details }) => {
  if (!details) return;
  for (const key of TEXT) form.elements[key].value = details[key] ?? "";
  form.elements.privacy.checked = Boolean(details.privacy);
  if (!details.asked) message.textContent = "New: a few common questions below. Answer them once, press Save, and far fewer jobs wait for you.";
  resume = details.resume ?? null;
  showResume();
  showFields();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const file = form.elements.resume.files[0];
    if (file && !/\.(pdf|docx?)$/i.test(file.name)) return void (message.textContent = "Not saved. The resume has to be a PDF or Word file.");
    if (file && file.size > MAX_RESUME) return void (message.textContent = "Not saved. The resume has to be under 5 MB.");
    form.elements.location.value = fullPlace(form.elements.location.value.trim());
    if (!form.elements.location.value.includes(",")) return void (message.textContent = "Not saved. Write where you live as city, province or state, country.");
    const empty = Object.entries({ linkedin: "LinkedIn", work: "countries where you can work", sponsor: "visa sponsorship" }).filter(([key]) => !form.elements[key].value.trim()).map(([, name]) => name);
    if (empty.length && warned !== empty.join()) {
      warned = empty.join();
      message.textContent = `Not saved yet. Still empty: ${empty.join(", ")}. Most companies ask for these. Fill them in, or press Save again to leave them.`;
      return message.scrollIntoView({ block: "center" });
    }
    const next = file ? await readFile(file) : resume;
    const details = Object.fromEntries(TEXT.map((key) => [key, form.elements[key].value.trim()]));
    await chrome.storage.local.set({ details: { ...details, privacy: form.elements.privacy.checked, asked: true, resume: next, savedAt: Date.now() } });
    resume = next;
    form.elements.resume.value = "";
    showResume();
    message.textContent = "Saved. Now open the jobs page on Reblet and press Start applying.";
  } catch (err) {
    console.error(err);
    message.textContent = "Couldn't save. Try again.";
  }
});

// Asked on the button itself: Chrome shows no question boxes from inside another site's page.
const clear = document.getElementById("clear");
const CLEAR = clear.textContent;
clear.addEventListener("click", async () => {
  if (clear.textContent === CLEAR) {
    clear.textContent = "Press again to delete";
    setTimeout(() => (clear.textContent = CLEAR), 4000);
    return;
  }
  clear.textContent = CLEAR;
  await chrome.storage.local.remove(["details", "memory"]);
  resume = null;
  form.reset();
  showResume();
  message.textContent = "Deleted.";
});
