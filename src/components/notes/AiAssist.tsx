"use client";

import { useState } from "react";
import type { Editor, JSONContent } from "@tiptap/react";
import { fromMarkdown } from "./markdown";

const SELECTION_ACTIONS: [string, string][] = [
  ["improve", "Improve writing"],
  ["fix", "Fix spelling & grammar"],
  ["shorter", "Make shorter"],
  ["longer", "Make longer"],
  ["simpler", "Simplify language"],
  ["professional", "Make it professional"],
  ["casual", "Make it casual"],
  ["summarize", "Summarize"],
  ["actions", "Find action items"],
  ["explain", "Explain this"],
];
const PAGE_ACTIONS: [string, string][] = [
  ["continue", "Continue writing"],
  ["summarize", "Summarize this page"],
  ["actions", "Find action items"],
];
const LANGUAGES = ["Spanish", "French", "German", "Hindi", "Telugu", "Tamil", "Chinese", "Japanese", "Korean", "Portuguese", "Arabic", "English"];

// What the answer replaces or follows: the selection, or the cursor when there is none.
export type AiTarget = { from: number; to: number; selection: boolean };

function Sparkle({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" />
    </svg>
  );
}

export { Sparkle };

// AI writing help: pick an action (or ask anything), preview the answer, then replace or insert it.
export default function AiAssist({ editor, target, onClose }: { editor: Editor; target: AiTarget; onClose: () => void }) {
  const [prompt, setPrompt] = useState("");
  const [lang, setLang] = useState("Spanish");
  const [translating, setTranslating] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" | "error"; result?: string; error?: string; last?: { action: string; prompt?: string } }>({ status: "idle" });

  function sourceText() {
    const { doc } = editor.state;
    if (target.selection) return doc.textBetween(target.from, target.to, "\n", " ");
    // Without a selection, the page so far is the context (most recent part if it's long).
    return doc.textBetween(0, Math.min(target.to, doc.content.size), "\n", " ").slice(-6000);
  }

  async function run(action: string, ask?: string) {
    setState({ status: "loading", last: { action, prompt: ask } });
    try {
      const r = await fetch("/api/notes/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, text: sourceText(), prompt: ask, lang }),
      });
      const d = await r.json().catch(() => null);
      if (!r.ok) throw new Error(d?.error || "AI couldn't answer right now");
      setState({ status: "done", result: d.result, last: { action, prompt: ask } });
    } catch (e) {
      setState({ status: "error", error: e instanceof Error ? e.message : "AI couldn't answer right now", last: { action, prompt: ask } });
    }
  }

  function blocks(): JSONContent[] {
    return fromMarkdown(state.result ?? "");
  }

  function replace() {
    const content = blocks();
    // A one-paragraph answer goes inline, so it doesn't split the paragraph it replaces.
    const inline = content.length === 1 && content[0].type === "paragraph" ? content[0].content ?? [] : content;
    editor.chain().focus().insertContentAt({ from: target.from, to: target.to }, inline).run();
    onClose();
  }

  function insertBelow() {
    const { doc } = editor.state;
    const $to = doc.resolve(Math.min(target.to, doc.content.size));
    const here = $to.depth >= 1 ? $to.node(1) : null;
    // An empty line at the cursor is replaced rather than left above the answer.
    if (!target.selection && here && here.type.name === "paragraph" && here.content.size === 0) {
      editor.chain().focus().insertContentAt({ from: $to.before(1), to: $to.after(1) }, blocks()).run();
    } else {
      const at = $to.depth >= 1 ? $to.after(1) : doc.content.size;
      editor.chain().focus().insertContentAt(at, blocks()).run();
    }
    onClose();
  }

  const actions = target.selection ? SELECTION_ACTIONS : PAGE_ACTIONS;

  return (
    <div className="w-[min(340px,calc(100vw-24px))]" onKeyDown={(e) => e.key === "Escape" && onClose()}>
      {state.status === "done" ? (
        <div className="p-1">
          <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl bg-gray-50 p-2.5 text-sm leading-relaxed text-gray-800 dark:bg-white/[0.04] dark:text-zinc-200">{state.result}</div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {target.selection && (
              <button type="button" onClick={replace} className="h-8 cursor-pointer rounded-full bg-gray-900 px-3 text-xs font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200">
                Replace
              </button>
            )}
            <button
              type="button"
              onClick={insertBelow}
              className={`h-8 cursor-pointer rounded-full px-3 text-xs font-semibold ${
                target.selection ? "border border-gray-200 text-gray-800 hover:bg-gray-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-white/[0.06]" : "bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-black"
              }`}
            >
              Insert below
            </button>
            <button
              type="button"
              onClick={() => state.last && run(state.last.action, state.last.prompt)}
              className="h-8 cursor-pointer rounded-full px-3 text-xs text-gray-600 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/[0.06]"
            >
              Try again
            </button>
            <button type="button" onClick={onClose} className="ml-auto h-8 cursor-pointer rounded-full px-3 text-xs text-gray-600 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/[0.06]">
              Discard
            </button>
          </div>
        </div>
      ) : (
        <>
          <form
            className="flex items-center gap-2 border-b border-gray-100 px-2.5 py-2 dark:border-zinc-800"
            onSubmit={(e) => {
              e.preventDefault();
              if (prompt.trim()) run("ask", prompt.trim());
            }}
          >
            <span className="text-[#8b5cf6]">
              <Sparkle />
            </span>
            <input
              autoFocus
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={state.status === "loading"}
              placeholder={target.selection ? "Ask AI to edit this…" : "Ask AI to write anything…"}
              aria-label="Ask AI"
              className="h-7 min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
            />
          </form>
          {state.status === "loading" ? (
            <div className="flex items-center gap-2 px-3 py-3 text-sm text-gray-500 dark:text-zinc-400" aria-live="polite">
              <span className="notes-ai-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              AI is writing…
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto p-1">
              {state.status === "error" && <p className="px-2 py-1.5 text-xs text-red-600 dark:text-red-400">{state.error}</p>}
              {actions.map(([action, label]) => (
                <button key={action} type="button" onClick={() => run(action)} className="note-menu-item">
                  {label}
                </button>
              ))}
              {target.selection &&
                (translating ? (
                  <div className="flex items-center gap-1.5 px-2 py-1">
                    <select
                      value={lang}
                      onChange={(e) => setLang(e.target.value)}
                      aria-label="Language"
                      className="h-8 min-w-0 flex-1 rounded-full border border-gray-200 bg-white px-1.5 text-sm text-gray-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                    <button type="button" onClick={() => run("translate")} className="h-8 cursor-pointer rounded-full bg-gray-900 px-3 text-xs font-semibold text-white dark:bg-white dark:text-black">
                      Translate
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setTranslating(true)} className="note-menu-item">
                    Translate…
                  </button>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
