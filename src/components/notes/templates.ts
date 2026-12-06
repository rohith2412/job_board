import type { JSONContent } from "@tiptap/core";

// Starting points offered on the notes home page.
export type Template = { id: string; title: string; icon: string; blurb: string; content: JSONContent };

const p = (text?: string, marks?: JSONContent["marks"]): JSONContent => ({ type: "paragraph", content: text ? [{ type: "text", text, ...(marks ? { marks } : {}) }] : undefined });
const h = (level: number, text: string): JSONContent => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
const todo = (...items: string[]): JSONContent => ({ type: "taskList", content: items.map((t) => ({ type: "taskItem", attrs: { checked: false }, content: [p(t)] })) });
const bullets = (...items: string[]): JSONContent => ({ type: "bulletList", content: items.map((t) => ({ type: "listItem", content: [p(t)] })) });
const callout = (icon: string, text: string): JSONContent => ({ type: "callout", attrs: { icon }, content: [p(text)] });
const cell = (text: string, header = false): JSONContent => ({ type: header ? "tableHeader" : "tableCell", content: [p(text || undefined)] });
const table = (head: string[], rows: string[][]): JSONContent => ({
  type: "table",
  content: [
    { type: "tableRow", content: head.map((t) => cell(t, true)) },
    ...rows.map((r) => ({ type: "tableRow", content: r.map((t) => cell(t)) })),
  ],
});
const toggle = (summary: string, ...body: JSONContent[]): JSONContent => ({
  type: "details",
  attrs: { open: false },
  content: [
    { type: "detailsSummary", content: [{ type: "text", text: summary }] },
    { type: "detailsContent", content: body.length ? body : [p()] },
  ],
});

export const TEMPLATES: Template[] = [
  {
    id: "applications",
    title: "Job applications",
    icon: "💼",
    blurb: "Track every role you apply to",
    content: {
      type: "doc",
      content: [
        callout("🎯", "One row per application. Update the status as you hear back."),
        table(
          ["Company", "Role", "Status", "Applied", "Next step"],
          [
            ["", "", "Applied", "", ""],
            ["", "", "", "", ""],
            ["", "", "", "", ""],
          ]
        ),
        h(2, "Follow-ups this week"),
        todo("", ""),
      ],
    },
  },
  {
    id: "interview",
    title: "Interview prep",
    icon: "🧠",
    blurb: "Stories, questions and a checklist",
    content: {
      type: "doc",
      content: [
        h(2, "About the company"),
        bullets("What they build:", "Why I want to work there:", "Recent news:"),
        h(2, "My stories"),
        toggle("A project I'm proud of", p("Situation, task, action, result.")),
        toggle("A time I disagreed with a teammate", p("Situation, task, action, result.")),
        toggle("A bug that took me a while to find", p("Situation, task, action, result.")),
        h(2, "Questions to ask them"),
        bullets("What does a great first 90 days look like?", "How does the team review code?", ""),
        h(2, "Day before"),
        todo("Re-read the job post", "Test camera and mic", "Prepare a quiet room"),
      ],
    },
  },
  {
    id: "leetcode",
    title: "LeetCode tracker",
    icon: "💻",
    blurb: "Problems, patterns and what you learned",
    content: {
      type: "doc",
      content: [
        table(
          ["Problem", "Difficulty", "Pattern", "Solved", "Notes"],
          [
            ["Two Sum", "Easy", "Hash map", "", ""],
            ["", "", "", "", ""],
            ["", "", "", "", ""],
          ]
        ),
        h(2, "Patterns to review"),
        todo("Sliding window", "Two pointers", "Binary search on the answer", "Topological sort"),
        { type: "codeBlock", attrs: { language: "python" }, content: [{ type: "text", text: "def solve(nums):\n    seen = {}\n    for i, n in enumerate(nums):\n        pass" }] },
      ],
    },
  },
  {
    id: "meeting",
    title: "Meeting notes",
    icon: "📅",
    blurb: "Agenda, notes and action items",
    content: {
      type: "doc",
      content: [
        p("Date:  ·  Attendees: "),
        h(2, "Agenda"),
        bullets("", ""),
        h(2, "Notes"),
        p(),
        h(2, "Action items"),
        todo("", ""),
      ],
    },
  },
  {
    id: "week",
    title: "Weekly plan",
    icon: "✅",
    blurb: "Goals and a to-do list for the week",
    content: {
      type: "doc",
      content: [
        h(2, "This week's goals"),
        todo("", "", ""),
        h(2, "Monday"),
        todo(""),
        h(2, "Tuesday"),
        todo(""),
        h(2, "Wednesday"),
        todo(""),
        h(2, "Thursday"),
        todo(""),
        h(2, "Friday"),
        todo(""),
        { type: "horizontalRule" },
        h(3, "Wins"),
        p(),
      ],
    },
  },
];
