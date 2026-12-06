import type { JSONContent } from "@tiptap/core";

// A page as Markdown, for the "Export" menu item. Sub-pages become links to their pages on Reblet.

function inline(nodes: JSONContent[] | undefined): string {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === "hardBreak") return "  \n";
      let t = n.text ?? "";
      for (const m of n.marks ?? []) {
        if (m.type === "bold") t = `**${t}**`;
        else if (m.type === "italic") t = `_${t}_`;
        else if (m.type === "strike") t = `~~${t}~~`;
        else if (m.type === "code") t = `\`${t}\``;
        else if (m.type === "link") t = `[${t}](${m.attrs?.href})`;
      }
      return t;
    })
    .join("");
}

function block(n: JSONContent, indent: string, titles: (id: string) => string): string {
  const kids = n.content ?? [];
  const sub = (prefix: (i: number) => string) =>
    kids
      .map((item, i) => {
        const [first, ...rest] = item.content ?? [];
        const head = `${indent}${prefix(i)}${first ? inline(first.content) : ""}`;
        const more = rest.map((r) => block(r, `${indent}   `, titles)).filter(Boolean);
        return [head, ...more].join("\n");
      })
      .join("\n");
  switch (n.type) {
    case "paragraph":
      return indent + inline(kids);
    case "heading":
      return `${"#".repeat(Number(n.attrs?.level) || 1)} ${inline(kids)}`;
    case "bulletList":
      return sub(() => "- ");
    case "orderedList":
      return sub((i) => `${(Number(n.attrs?.start) || 1) + i}. `);
    case "taskList":
      return kids
        .map((item) => {
          const [first, ...rest] = item.content ?? [];
          const head = `${indent}- [${item.attrs?.checked ? "x" : " "}] ${first ? inline(first.content) : ""}`;
          return [head, ...rest.map((r) => block(r, `${indent}   `, titles))].join("\n");
        })
        .join("\n");
    case "blockquote":
      return kids.map((k) => `> ${block(k, "", titles)}`).join("\n");
    case "callout":
      return kids.map((k, i) => `> ${i === 0 ? `${n.attrs?.icon ?? "💡"} ` : ""}${block(k, "", titles)}`).join("\n");
    case "codeBlock":
      return `\`\`\`${n.attrs?.language && n.attrs.language !== "plaintext" ? n.attrs.language : ""}\n${inline(kids)}\n\`\`\``;
    case "horizontalRule":
      return "---";
    case "details": {
      const [summary, body] = kids;
      return `<details>\n<summary>${inline(summary?.content)}</summary>\n\n${(body?.content ?? []).map((k) => block(k, "", titles)).join("\n\n")}\n</details>`;
    }
    case "table": {
      const rows = kids.map((row) => `| ${(row.content ?? []).map((c) => (c.content ?? []).map((k) => inline(k.content)).join(" ").replace(/\|/g, "\\|")).join(" | ")} |`);
      if (!rows.length) return "";
      const cols = kids[0].content?.length ?? 1;
      return [rows[0], `| ${Array(cols).fill("---").join(" | ")} |`, ...rows.slice(1)].join("\n");
    }
    case "image":
      return `![${n.attrs?.alt ?? ""}](${n.attrs?.src})`;
    case "video":
    case "youtube":
      return String(n.attrs?.src ?? "");
    case "pageLink":
      return `[${titles(String(n.attrs?.id))}](https://www.reblet.com/notes/${n.attrs?.id})`;
    case "drawing": {
      const words = (Array.isArray(n.attrs?.elements) ? (n.attrs.elements as { text?: unknown }[]) : []).map((e) => (typeof e.text === "string" ? e.text.trim() : "")).filter(Boolean);
      return `*[Drawing${words.length ? `: ${words.join(" · ")}` : ""}]*`;
    }
    default:
      return kids.map((k) => block(k, indent, titles)).join("\n\n");
  }
}

export function toMarkdown(title: string, doc: JSONContent | null, titles: (id: string) => string): string {
  const body = (doc?.content ?? []).map((n) => block(n, "", titles)).join("\n\n");
  return `# ${title || "Untitled"}\n\n${body}\n`;
}

// ---- Markdown in (AI answers) -----------------------------------------------------------------------------

// **bold**, *italic* / _italic_, `code` and [links](https://…) as text nodes.
function inlineFrom(text: string): JSONContent[] {
  const out: JSONContent[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\((https?:\/\/[^)\s]+)\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ type: "text", text: text.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith("**")) out.push({ type: "text", text: t.slice(2, -2), marks: [{ type: "bold" }] });
    else if (t.startsWith("`")) out.push({ type: "text", text: t.slice(1, -1), marks: [{ type: "code" }] });
    else if (t.startsWith("[")) out.push({ type: "text", text: t.slice(1, t.indexOf("]")), marks: [{ type: "link", attrs: { href: m[2] } }] });
    else out.push({ type: "text", text: t.slice(1, -1), marks: [{ type: "italic" }] });
    last = m.index! + t.length;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out.filter((n) => n.text);
}

const para = (text: string): JSONContent => {
  const content = inlineFrom(text);
  return content.length ? { type: "paragraph", content } : { type: "paragraph" };
};

// Blocks from simple Markdown: headings, bullets, numbered lists, to-dos, quotes, code and paragraphs.
export function fromMarkdown(md: string): JSONContent[] {
  const lines = md.replace(/\r/g, "").split("\n");
  const blocks: JSONContent[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++;
      blocks.push({ type: "codeBlock", attrs: { language: fence[1] || "plaintext" }, content: code.length ? [{ type: "text", text: code.join("\n") }] : undefined });
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)/);
    if (heading) {
      blocks.push({ type: "heading", attrs: { level: heading[1].length }, content: inlineFrom(heading[2]) });
      i++;
      continue;
    }
    if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items: JSONContent[] = [];
      while (i < lines.length && /^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)/)!;
        items.push({ type: "taskItem", attrs: { checked: m[1] !== " " }, content: [para(m[2])] });
        i++;
      }
      blocks.push({ type: "taskList", content: items });
      continue;
    }
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: JSONContent[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i]) && !/^\s*[-*]\s+\[[ xX]\]/.test(lines[i])) {
        items.push({ type: "listItem", content: [para(lines[i].replace(/^\s*[-*•]\s+/, ""))] });
        i++;
      }
      if (items.length) {
        blocks.push({ type: "bulletList", content: items });
        continue;
      }
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: JSONContent[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push({ type: "listItem", content: [para(lines[i].replace(/^\s*\d+[.)]\s+/, ""))] });
        i++;
      }
      blocks.push({ type: "orderedList", content: items });
      continue;
    }
    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
      blocks.push({ type: "blockquote", content: [para(quote.join(" "))] });
      continue;
    }
    // A paragraph runs until a line that starts another block; at least this line is taken, so it always moves on.
    const text: string[] = [lines[i++]];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|\s*[-*•]\s+|\s*\d+[.)]\s+|>)/.test(lines[i])) text.push(lines[i++]);
    blocks.push(para(text.join(" ").trim()));
  }
  return blocks;
}
