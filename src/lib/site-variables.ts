import { usingDemoDatabase } from "@/lib/demo-db";
import { connectDB } from "@/lib/mongodb";
import { decrypt, encrypt } from "@/lib/secret-box";
import { SiteVariable, type ISiteVariable } from "@/models/SiteVariable";

// Variables the admin adds on the admin page, on top of the ones in Vercel. They are put in process.env when a copy of
// the site starts (instrumentation.ts) and looked at again every minute, so the rest of the code reads them as usual.
// One saved here wins over Vercel's; removing it brings Vercel's back.

const MAX = 50;

// Names that can't come from the database, and why.
function refuse(name: string): string {
  if (!/^[A-Z][A-Z0-9_]{0,63}$/.test(name)) return "Use capital letters, numbers and _ in the name, like OPENAI_API_KEY.";
  if (name === "MONGODB_URI" || name.startsWith("NEXTAUTH_")) return `${name} has to stay in Vercel: the site needs it before it can read what's saved here.`;
  if (name.startsWith("NEXT_PUBLIC_")) return `${name} has to stay in Vercel: it's built into the pages when the site is deployed.`;
  if (name === "CRON_SECRET") return "CRON_SECRET has to stay in Vercel: your Mac uses the same one to update the site every hour.";
  if (/^(NODE_|NEXT_|VERCEL|FIREWALL_|AWS_|LD_|DYLD_|D1_API_BASE$|PATH$|HOME$|TZ$|(HTTPS?|ALL|NO)_PROXY$)/.test(name)) return `${name} can't be changed here: the server itself uses it.`;
  return "";
}

// ---- Putting them to work ----

// What process.env had before, by name. On the global because the start-up code and the admin API are bundled apart.
const shared = globalThis as typeof globalThis & { siteVariablesBefore?: Map<string, string | undefined> };
const before = (shared.siteVariablesBefore ??= new Map());

export async function loadVariables(): Promise<void> {
  await connectDB();
  const now = new Map<string, string>();
  for (const { _id, value } of await SiteVariable.find().lean<ISiteVariable[]>()) {
    const text = decrypt(_id, value);
    if (text && !refuse(_id)) now.set(_id, text);
  }
  for (const [name, old] of before) {
    if (now.has(name)) continue;
    if (old === undefined) delete process.env[name];
    else process.env[name] = old;
    before.delete(name);
  }
  for (const [name, text] of now) {
    if (!before.has(name)) before.set(name, process.env[name]);
    process.env[name] = text;
  }
}

// ---- The admin page ----

export async function variableNames(): Promise<string[]> {
  await connectDB();
  return (await SiteVariable.find().select("_id").sort({ _id: 1 }).lean<{ _id: string }[]>()).map((v) => v._id);
}

export async function showVariable(name: string): Promise<string> {
  await connectDB();
  return decrypt(name, (await SiteVariable.findById(name).lean<ISiteVariable>())?.value);
}

// Returns what is wrong, or "" when it's saved.
export async function saveVariable(rawName: unknown, rawValue: unknown): Promise<string> {
  const name = typeof rawName === "string" ? rawName.trim() : "", value = typeof rawValue === "string" ? rawValue.trim() : "";
  const wrong = refuse(name);
  if (wrong) return wrong;
  if (!value) return "Add a value.";
  if (value.length > 5000 || value.includes("\0")) return "That value is too long.";
  if (usingDemoDatabase() && /^(sk|rk)_live_/.test(value)) return "The demo can't take a live Stripe key, so it never charges real cards.";
  const names = await variableNames();
  if (!names.includes(name) && names.length >= MAX) return `You can save up to ${MAX} variables.`;
  await SiteVariable.updateOne({ _id: name }, { $set: { value: encrypt(name, value), updatedAt: new Date() } }, { upsert: true });
  await loadVariables();
  return "";
}

export async function removeVariable(name: string): Promise<void> {
  await connectDB();
  await SiteVariable.deleteOne({ _id: name });
  await loadVariables();
}
