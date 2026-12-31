// The page where people save their details. They stay in this browser's storage for the extension.
const form = document.getElementById("form");
const message = document.getElementById("message");
const resumeName = document.getElementById("resume-name");
const RESUME_HINT = resumeName.textContent;
const MAX_RESUME = 5 * 1024 * 1024;
const TEXT = ["firstName", "lastName", "preferredName", "email", "phone", "location", "linkedin", "github", "website"];
let resume = null;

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
  resume = details.resume ?? null;
  showResume();
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    const file = form.elements.resume.files[0];
    if (file && !/\.(pdf|docx?)$/i.test(file.name)) return void (message.textContent = "Not saved. The resume has to be a PDF or Word file.");
    if (file && file.size > MAX_RESUME) return void (message.textContent = "Not saved. The resume has to be under 5 MB.");
    const next = file ? await readFile(file) : resume;
    const details = Object.fromEntries(TEXT.map((key) => [key, form.elements[key].value.trim()]));
    await chrome.storage.local.set({ details: { ...details, resume: next } });
    resume = next;
    form.elements.resume.value = "";
    showResume();
    message.textContent = "Saved. Now press Apply on jobs on Reblet. Click the Reblet icon to see them all and send them.";
  } catch (err) {
    console.error(err);
    message.textContent = "Couldn't save. Try again.";
  }
});

document.getElementById("clear").addEventListener("click", async () => {
  if (!confirm("Delete your saved details and resume from this browser?")) return;
  await chrome.storage.local.remove("details");
  resume = null;
  form.reset();
  showResume();
  message.textContent = "Deleted.";
});
