import { connectDB } from "@/lib/mongodb";
import { JobContact } from "@/models/JobContact";

// Emails a company put in its own job post for applicants: a recruiter, a careers inbox. Only what the post itself
// says is kept, never guessed or looked up elsewhere, and it goes when the job does. Addresses given for something
// else (asking for a disability accommodation, privacy requests, warnings about fake recruiters, agencies) are left out:
// they aren't for applicants, and writing to them would be a nuisance.

export type ContactKind = "hiring" | "person" | "general";
export type Contact = { email: string; kind: ContactKind };

const EMAIL = /[a-z0-9][a-z0-9._%+-]*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,15}(?![a-z0-9-])/gi;
// What the address itself is for.
const NOT_FOR_APPLICANTS =
  /accomm?odation|accessib|amenagement|^(?:.*[._-])?(?:ada|adaaa|disab\w*|privacy|datenschutz\w*|dataprivacy|dataprotection|dataprotection\w*|privacy\w*|gdpr|dpo|legal|compliance|security|abuse|fraud\w*|phishing|spam|scams?|whistle\w*|firstname|no-?reply|do-?not-?reply|eeo|eeoc|oeo|unsubscribe|press|media|invest\w*|billing|support|helpdesk|webmaster|postmaster)(?:[._-].*)?$/i;
const EXAMPLE = /@(?:example|email|domain|yourcompany|company|test)\.[a-z]+$|\.(?:gov|mil)$|@(?:.*\.)?(?:sentry|wixpress|greenhouse|lever|ashbyhq|workable|workablemail|smartrecruiters|recruitee|personio|bamboohr|myworkday)\.[a-z]+$/i;
// What the sentence around it is about.
const OTHER_MATTER =
  /accommodat|accomodat|disabilit|accessib|reasonable adjust|privacy|personal data|data protection|datenschutz|gdpr|ccpa|fraud|scam|phish|impersonat|legitimate|official (?:company )?(?:e-?mail|domain)|e-?mail(?:s)? (?:address(?:es)? )?(?:ending|that ends?|from)|only (?:come|contact|email)|unsolicited|(?:staffing|recruit\w+|third[- ]party) (?:agenc|firm|vendor)|suspicious|seems? off|purported|on behalf of|impost[eo]r|remove (?:it|your)|data we (?:collect|hold)|opt(?:ing)?[- ]out|alternative (?:method|format|means)|fair chance|am[ée]nagement|handicap|behinder|personenbezogen|report (?:it|any|this)|equal (?:employment )?opportunit/i;
const HIRING = /(?:^|[._-])(?:jobs?|careers?|career|karriere|hr|hiring|recruit\w*|talent\w*|people\w*|bewerbung\w*|apply|applications?|resumes?|cvs?|work|join\w*|personal|rrhh|rh|emplois?|recrutement|vacatures?|internships?|interns?|campus)(?:[._-]|$)/i;
const GENERAL = /^(?:info|hello|hi|contact|office|admin|mail|team|enquiries|inquiries|general|kontakt)$/i;

// A file name that looks like an address (logo@2x.png), and a sender posing as a company (acme.com@gmail.com).
const NOT_AN_ADDRESS = /\.(?:png|jpe?g|gif|svg|webp|ico|css|js)$|\.com@/i;

// The next word of the post stuck to the end of the domain (acme.dewir, acme.comwww.acme.com), but not endings that are
// real (.design, .company, .network).
const STUCK = /\.(com|de|org|net|nl|fr)(?:www\..*|(?!(?<=com)(?:munity|pany|puter)$|(?<=de)(?:sign|ntal|ntist|livery|als|gree|v)$|(?<=org)anic$|(?<=net)work$)[a-z]+)$|\.(co)(?:for|and|or|to|with)$/;

// The address without what the post had stuck to it: a phone number in front, the domain written twice. Empty when it
// isn't one for applicants.
export function cleanEmail(raw: string): string {
  const email = raw.trim().toLowerCase().replace(/^\+?\d[\d-]{5,}(?=[a-z])/, "").replace(/^[._%+-]+/, "").replace(/@(.+\.[a-z]+)\1$/, "@$1").replace(STUCK, ".$1$2");
  const name = email.slice(0, email.indexOf("@"));
  return !name || name.length > 40 || NOT_FOR_APPLICANTS.test(name) || EXAMPLE.test(email) || NOT_AN_ADDRESS.test(email) ? "" : email;
}

export function kindOf(email: string): ContactKind {
  const name = email.slice(0, email.indexOf("@"));
  return HIRING.test(name) ? "hiring" : GENERAL.test(name) ? "general" : "person";
}

// The sentence or line an address is in, with a little of what comes before.
function around(text: string, at: number, length: number) {
  const before = text.slice(Math.max(0, at - 320), at);
  const after = text.slice(at + length, at + length + 90);
  const from = Math.max(before.lastIndexOf("\n\n"), 0);
  const to = after.search(/\n/);
  return before.slice(from) + after.slice(0, to < 0 ? undefined : to);
}

export function contactsIn(text: string): Contact[] {
  const found = new Map<string, Contact>();
  for (const m of text.matchAll(EMAIL)) {
    const email = cleanEmail(m[0]);
    if (!email || found.has(email)) continue;
    if (OTHER_MATTER.test(around(text, m.index, m[0].length))) continue;
    found.set(email, { email, kind: kindOf(email) });
    if (found.size >= 5) break;
  }
  return [...found.values()];
}

// Keeps the addresses in some jobs' texts; returns how many jobs had one.
export async function saveContacts(rows: { slug: string; company: string; text: string }[], now = new Date()): Promise<number> {
  const withEmails = rows.map((r) => ({ slug: r.slug, company: r.company, emails: contactsIn(r.text) })).filter((r) => r.emails.length);
  if (!withEmails.length) return 0;
  await connectDB();
  await JobContact.bulkWrite(
    withEmails.map((r) => ({ updateOne: { filter: { slug: r.slug }, update: { $set: { company: r.company, emails: r.emails }, $setOnInsert: { foundAt: now } }, upsert: true } }))
  );
  return withEmails.length;
}

export async function deleteContacts(slugs: string[]) {
  if (slugs.length) await JobContact.deleteMany({ slug: { $in: slugs } });
}
