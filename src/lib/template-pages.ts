import { randomBytes } from "node:crypto";
import type { JSONContent } from "@tiptap/core";
import { connectDB } from "@/lib/mongodb";
import { askJSON, parseJSON, type ChatMessage } from "@/lib/ai-json";
import { Note } from "@/models/Note";
import { User } from "@/models/User";

// Free notes templates for students and freshers in India, made by AI and kept as shared pages in a "Templates"
// folder in the admin's notes, one per LinkedIn post. Topics come from the list below, then from the AI.

const ADMIN_EMAIL = "rohithra75@gmail.com";
const FOLDER_TITLE = "Templates";

export const TEMPLATE_TOPICS = [
  "Off-campus job application tracker",
  "Campus placement prep plan",
  "90-day DSA plan",
  "Offer comparison sheet",
  "Resume checklist for freshers",
  "HR interview answers for freshers",
  "Aptitude round prep plan",
  "Mock interview log",
  "Internship application tracker",
  "System design interview checklist",
  "DSA patterns cheat sheet",
  "DBMS revision sheet",
  "Operating systems revision sheet",
  "Computer networks revision sheet",
  "OOP concepts revision sheet",
  "SQL interview questions",
  "Behavioural interview stories (STAR)",
  "LinkedIn profile checklist for students",
  "Referral request tracker",
  "Final year project planner",
  "Hackathon planner",
  "Weekly study planner",
  "Semester exam planner",
  "Coding contest log",
  "Git commands cheat sheet",
  "Java interview revision",
  "Python interview revision",
  "JavaScript interview revision",
  "React interview revision",
  "First week at a new job checklist",
  "Salary negotiation notes for freshers",
  "Open source contribution tracker",
  "GSoC proposal checklist",
  "MS abroad application tracker",
  "Group discussion prep",
  "Portfolio website checklist",
  "Side project planner",
  "30-day web development plan",
  "Machine learning study plan",
  "AWS certification study plan",
  "Joining and notice period checklist",
  "Student monthly budget",
  "Daily habit tracker",
  "Reading list for engineers",
  "Learning journal",
];

async function adminId() {
  const admin = (await User.findOne({ email: ADMIN_EMAIL }).select("_id").lean()) as { _id: unknown } | null;
  if (!admin) throw new Error("No admin account");
  return admin._id;
}

async function folder(owner: unknown) {
  const existing = (await Note.findOne({ owner, parent: null, title: FOLDER_TITLE, board: false, trashedAt: { $exists: false } }).select("_id").lean()) as {
    _id: unknown;
  } | null;
  if (existing) return existing._id;
  const made = await Note.create({ owner, parent: null, title: FOLDER_TITLE, icon: "🗂️", content: { type: "doc", content: [{ type: "paragraph" }] }, order: Date.now() });
  return made._id;
}

async function madeTitles(owner: unknown) {
  const parent = await folder(owner);
  return ((await Note.find({ owner, parent, trashedAt: { $exists: false } }).select("title").lean()) as unknown as { title: string }[]).map((n) =>
    n.title.toLowerCase()
  );
}

// The next template nobody has made yet: down the list, then a new topic from the AI.
export async function nextTemplateTopic(): Promise<string | null> {
  await connectDB();
  const titles = await madeTitles(await adminId());
  const listed = TEMPLATE_TOPICS.find((t) => !titles.includes(t.toLowerCase()));
  if (listed) return listed;
  const answer = parseJSON<{ topic?: string }>(
    await askJSON(
      [
        {
          role: "user",
          content: `Suggest one notes template that engineering students or freshers in India would actually use (placements, interviews, studying, first job). Not any of these: ${titles.join("; ")}. Reply as JSON: {"topic": "<title, under 45 characters>"}`,
        },
      ],
      { temperature: 0.9 }
    )
  );
  const topic = answer?.topic?.trim();
  return topic && topic.length <= 45 && !titles.includes(topic.toLowerCase()) ? topic : null;
}

type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "callout"; text: string }
  | { type: "todo" | "bullets" | "numbered"; items: string[] }
  | { type: "table"; rows: string[][] };
type Template = { icon: string; blocks: Block[] };

const EXAMPLE: Template & { title: string } = {
  title: "Off-campus job application tracker",
  icon: "📮",
  blocks: [
    { type: "callout", text: "Add a row the day you apply. Follow up after 7 days if you hear nothing." },
    { type: "heading", text: "Applications" },
    {
      type: "table",
      rows: [
        ["Company", "Role", "Applied via", "Date", "Status"],
        ["Company A", "SDE 1", "Referral", "3 Dec", "Applied"],
        ["Company B", "Software Engineer Trainee", "Careers page", "28 Nov", "OA received"],
        ["", "", "", "", ""],
      ],
    },
    { type: "heading", text: "Before you hit apply" },
    { type: "todo", items: ["Resume is one page and the role's keywords are in it", "Checked the eligibility (batch, CGPA, backlogs)", "Asked for a referral if you know someone there", "Saved the job description, links go dead"] },
    { type: "heading", text: "Where to look" },
    { type: "bullets", items: ["Company careers pages, checked weekly", "Referrals from seniors and LinkedIn connections", "Hiring challenges and off-campus drives"] },
    { type: "heading", text: "Status key" },
    { type: "bullets", items: ["Applied → OA received → Interview → Offer / Rejected", "No reply in 3 weeks: mark it Closed and move on"] },
  ],
};

const SYSTEM = `You make notes templates for engineering students and freshers in India: practical pages they fill in, not essays.
Return only JSON in exactly the same shape as this example:
${JSON.stringify({ icon: EXAMPLE.icon, blocks: EXAMPLE.blocks })}
Rules:
- 6 to 14 blocks. Use headings to split it into sections. Mix block types; use a table when people fill in rows, todo for checklists.
- Never start with a heading or paragraph that repeats the title; start with a callout saying how to use the page.
- Tables: 3 to 6 columns, a header row, then 2 or 3 rows: the first one or two filled with a realistic example (use "Company A", numbers like "12 LPA"), the last left empty.
- Concrete, specific to India where it matters (placements, off-campus, CGPA, CTC vs in-hand, notice period, service bonds). Short items, under 90 characters.
- icon: one emoji. Plain words, no marketing, no exclamation marks.`;

const text = (t: string) => (t ? [{ type: "text", text: t }] : undefined);
const para = (t: string): JSONContent => ({ type: "paragraph", content: text(t) });

export function toDoc(blocks: Block[]): JSONContent {
  const content: JSONContent[] = blocks.flatMap((b): JSONContent[] => {
    switch (b.type) {
      case "heading":
        return [{ type: "heading", attrs: { level: 2 }, content: text(b.text) }];
      case "paragraph":
        return [para(b.text)];
      case "callout":
        return [{ type: "callout", attrs: { icon: "💡" }, content: [para(b.text)] }];
      case "todo":
        return [{ type: "taskList", content: b.items.map((i) => ({ type: "taskItem", attrs: { checked: false }, content: [para(i)] })) }];
      case "bullets":
      case "numbered":
        return [{ type: b.type === "bullets" ? "bulletList" : "orderedList", content: b.items.map((i) => ({ type: "listItem", content: [para(i)] })) }];
      case "table": {
        const width = b.rows[0].length;
        return [
          {
            type: "table",
            content: b.rows.map((row, r) => ({
              type: "tableRow",
              content: Array.from({ length: width }, (_, c) => ({ type: r === 0 ? "tableHeader" : "tableCell", content: [para(String(row[c] ?? ""))] })),
            })),
          },
        ];
      }
    }
  });
  return { type: "doc", content };
}

function plainText(blocks: Block[]) {
  return blocks.map((b) => ("text" in b ? b.text : "items" in b ? b.items.join("\n") : b.rows.map((r) => r.join(" | ")).join("\n"))).join("\n");
}

// Checks the AI's answer: known block types, non-empty, sensible sizes. Returns the blocks or null.
function readTemplate(raw: unknown): Template | null {
  const t = raw as Partial<Template>;
  if (!t || !Array.isArray(t.blocks)) return null;
  const blocks: Block[] = [];
  for (const b of t.blocks as Block[]) {
    if (!b || typeof b !== "object") continue;
    if ((b.type === "heading" || b.type === "paragraph" || b.type === "callout") && typeof b.text === "string" && b.text.trim()) blocks.push({ type: b.type, text: b.text.trim() });
    else if ((b.type === "todo" || b.type === "bullets" || b.type === "numbered") && Array.isArray(b.items)) {
      const items = b.items.filter((i) => typeof i === "string" && i.trim()).map((i) => i.trim());
      if (items.length) blocks.push({ type: b.type, items });
    } else if (b.type === "table" && Array.isArray(b.rows) && b.rows.length >= 2 && b.rows.every((r) => Array.isArray(r))) {
      const rows = b.rows.map((r) => r.map((c) => String(c ?? "")));
      if (rows[0].length >= 2 && rows[0].length <= 6) blocks.push({ type: "table", rows });
    }
  }
  // The page already has the title; a first heading that repeats it is dropped.
  if (blocks[0]?.type === "heading") blocks.shift();
  if (blocks.length < 5) return null;
  return { icon: typeof t.icon === "string" && t.icon.trim() ? t.icon.trim().slice(0, 4) : "📋", blocks };
}

// Asks the AI for the template, up to two tries.
export async function aiTemplate(topic: string, until = Infinity): Promise<Template | null> {
  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    { role: "user", content: `Make the template: ${topic}` },
  ];
  for (let attempt = 0; attempt < 2 && (attempt === 0 || Date.now() < until); attempt++) {
    const answer = await askJSON(messages, { temperature: 0.5 });
    const made = readTemplate(parseJSON(answer));
    if (made) return made;
    messages.push({ role: "assistant", content: answer }, { role: "user", content: "That didn't match the shape or was too short. Send the whole JSON again, matching the example." });
  }
  return null;
}

// Makes the next template as a shared page. Returns the page (for its picture and link), or null if there's no topic
// or the AI's answer wasn't usable.
export async function makeTemplatePage(until = Infinity) {
  const topic = await nextTemplateTopic();
  if (!topic) return null;
  const made = topic === EXAMPLE.title ? { icon: EXAMPLE.icon, blocks: EXAMPLE.blocks } : await aiTemplate(topic, until);
  if (!made) return null;
  const owner = await adminId();
  const parent = await folder(owner);
  const content = toDoc(made.blocks);
  const note = await Note.create({
    owner,
    parent,
    title: topic,
    icon: made.icon,
    content,
    text: plainText(made.blocks),
    order: Date.now(),
    shared: true,
    shareId: randomBytes(12).toString("base64url"),
  });
  return { id: String(note._id), title: topic, icon: made.icon, content, shareId: note.shareId as string, updatedAt: note.updatedAt as Date };
}
