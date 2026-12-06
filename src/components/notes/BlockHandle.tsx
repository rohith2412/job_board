"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { Node as PMNode, Slice } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { NOTE_COLORS } from "@/lib/notes-schema";

type Target = { pos: number; node: PMNode; top: number; left: number };

const ITEM_TYPES = new Set(["listItem", "taskItem"]);

// Tells ProseMirror a block is being dragged, so dropping it in the editor moves it.
function markDragging(view: EditorView, dragging: { slice: Slice; move: boolean; node: NodeSelection }) {
  view.dragging = dragging as typeof view.dragging;
}

// The block under the pointer: the innermost list item, or else the top-level block.
function blockAt(editor: Editor, x: number, y: number): { pos: number; node: PMNode } | null {
  const { view } = editor;
  const box = view.dom.getBoundingClientRect();
  const hit = view.posAtCoords({ left: Math.min(Math.max(x, box.left + 24), box.right - 4), top: y });
  if (!hit) return null;
  const $pos = view.state.doc.resolve(hit.inside >= 0 ? hit.inside : hit.pos);
  for (let d = $pos.depth; d > 0; d--) {
    if (ITEM_TYPES.has($pos.node(d).type.name)) return { pos: $pos.before(d), node: $pos.node(d) };
  }
  if ($pos.depth >= 1) return { pos: $pos.before(1), node: $pos.node(1) };
  // Pointing at a leaf block (an image, a divider) at the top level.
  const node = view.state.doc.nodeAt(hit.inside >= 0 ? hit.inside : hit.pos);
  return node && node.isBlock ? { pos: hit.inside >= 0 ? hit.inside : hit.pos, node } : null;
}

const TURN_INTO: [string, string, (e: Editor) => void][] = [
  ["Text", "Aa", (e) => e.chain().focus().clearNodes().run()],
  ["Heading 1", "H1", (e) => e.chain().focus().clearNodes().setNode("heading", { level: 1 }).run()],
  ["Heading 2", "H2", (e) => e.chain().focus().clearNodes().setNode("heading", { level: 2 }).run()],
  ["Heading 3", "H3", (e) => e.chain().focus().clearNodes().setNode("heading", { level: 3 }).run()],
  ["To-do list", "☑", (e) => e.chain().focus().clearNodes().toggleTaskList().run()],
  ["Bulleted list", "•", (e) => e.chain().focus().clearNodes().toggleBulletList().run()],
  ["Numbered list", "1.", (e) => e.chain().focus().clearNodes().toggleOrderedList().run()],
  ["Quote", "❝", (e) => e.chain().focus().clearNodes().toggleBlockquote().run()],
  ["Code", "</>", (e) => e.chain().focus().clearNodes().toggleCodeBlock().run()],
];

// Notion's handle beside each block: "+" adds a block below, "⋮⋮" drags the block or opens its menu.
export default function BlockHandle({ editor, wrapper }: { editor: Editor; wrapper: React.RefObject<HTMLDivElement | null> }) {
  const [target, setTarget] = useState<Target | null>(null);
  const [menu, setMenu] = useState<Target | null>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapper.current;
    if (!wrap) return;
    let frame = 0;
    const onMove = (e: MouseEvent) => {
      if (handleRef.current?.contains(e.target as Node) || menu) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!editor.isEditable) return setTarget(null);
        const found = blockAt(editor, e.clientX, e.clientY);
        if (!found) return setTarget(null);
        const dom = editor.view.nodeDOM(found.pos) as HTMLElement | null;
        if (!dom || !(dom instanceof HTMLElement)) return setTarget(null);
        const rect = dom.getBoundingClientRect();
        const outer = wrap.getBoundingClientRect();
        const line = parseFloat(getComputedStyle(dom).lineHeight);
        const offset = Number.isFinite(line) ? Math.max(0, (Math.min(line, 44) - 24) / 2) : 0;
        setTarget({ ...found, top: rect.top - outer.top + offset, left: rect.left - outer.left - 50 });
      });
    };
    const onLeave = (e: MouseEvent) => {
      if (!wrap.contains(e.relatedTarget as Node)) setTarget(null);
    };
    // Typing hides the handle, as in Notion.
    const onKey = () => setTarget(null);
    wrap.addEventListener("mousemove", onMove);
    wrap.addEventListener("mouseleave", onLeave);
    editor.view.dom.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(frame);
      wrap.removeEventListener("mousemove", onMove);
      wrap.removeEventListener("mouseleave", onLeave);
      editor.view.dom.removeEventListener("keydown", onKey);
    };
  }, [editor, wrapper, menu]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // The block may have moved since the handle was placed; find it again by position.
  function current(t: Target) {
    const node = editor.state.doc.nodeAt(t.pos);
    return node ? { pos: t.pos, node } : null;
  }

  function add() {
    if (!target) return;
    const b = current(target);
    if (!b) return;
    if (b.node.type.name === "paragraph" && b.node.content.size === 0) {
      editor.chain().focus(b.pos + 1).insertContent("/").run();
    } else {
      const at = b.pos + b.node.nodeSize;
      editor.chain().insertContentAt(at, { type: "paragraph" }).focus(at + 1).insertContent("/").run();
    }
    setTarget(null);
  }

  function onDragStart(e: React.DragEvent) {
    if (!target || !e.dataTransfer) return;
    const b = current(target);
    if (!b) return;
    const { view } = editor;
    const selection = NodeSelection.create(view.state.doc, b.pos);
    view.dispatch(view.state.tr.setSelection(selection));
    const slice = selection.content();
    const { dom, text } = view.serializeForClipboard(slice);
    e.dataTransfer.clearData();
    e.dataTransfer.setData("text/html", dom.innerHTML);
    e.dataTransfer.setData("text/plain", text);
    e.dataTransfer.effectAllowed = "copyMove";
    const blockDom = view.nodeDOM(b.pos);
    if (blockDom instanceof HTMLElement) e.dataTransfer.setDragImage(blockDom, 0, 0);
    markDragging(view, { slice, move: true, node: selection });
  }

  function selectBlockText(b: { pos: number; node: PMNode }) {
    const { state } = editor;
    const from = b.pos + 1;
    const to = b.pos + b.node.nodeSize - 1;
    editor.view.dispatch(state.tr.setSelection(TextSelection.between(state.doc.resolve(from), state.doc.resolve(Math.max(from, to)))));
  }

  function act(run: (b: { pos: number; node: PMNode }) => void) {
    const b = menu && current(menu);
    setMenu(null);
    setTarget(null);
    if (b) run(b);
  }

  return (
    <>
      {target && !menu && (
        <div ref={handleRef} className="block-handle" style={{ top: target.top, left: target.left }}>
          <button type="button" onClick={add} aria-label="Add a block below" title="Add a block below">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <button
            type="button"
            draggable
            onDragStart={onDragStart}
            onDragEnd={() => setTarget(null)}
            onClick={() => {
              const b = current(target);
              if (!b) return;
              editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, b.pos)));
              setMenu(target);
            }}
            aria-label="Drag to move, click for options"
            title="Drag to move · Click for options"
            className="cursor-grab active:cursor-grabbing"
          >
            <svg width="12" height="16" viewBox="0 0 12 16" fill="currentColor" aria-hidden="true">
              {[3, 8, 13].flatMap((y) => [<circle key={`a${y}`} cx="3.5" cy={y} r="1.5" />, <circle key={`b${y}`} cx="8.5" cy={y} r="1.5" />])}
            </svg>
          </button>
        </div>
      )}
      {menu && (
        <div ref={menuRef} className="block-menu" style={{ top: menu.top + 28, left: Math.max(0, menu.left + 24) }} role="menu">
          <button type="button" role="menuitem" onClick={() => act((b) => editor.chain().focus().deleteRange({ from: b.pos, to: b.pos + b.node.nodeSize }).run())}>
            <span className="w-5 text-center" aria-hidden="true">🗑</span> Delete
          </button>
          <button type="button" role="menuitem" onClick={() => act((b) => editor.chain().focus().insertContentAt(b.pos + b.node.nodeSize, b.node.toJSON()).run())}>
            <span className="w-5 text-center" aria-hidden="true">⧉</span> Duplicate
          </button>
          {menu.node.isTextblock || ITEM_TYPES.has(menu.node.type.name) || ["blockquote", "bulletList", "orderedList", "taskList"].includes(menu.node.type.name) ? (
            <>
              <div className="block-menu-label">Turn into</div>
              {TURN_INTO.map(([label, icon, run]) => (
                <button
                  key={label}
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    act((b) => {
                      selectBlockText(b);
                      run(editor);
                    })
                  }
                >
                  <span className="w-5 text-center text-xs font-semibold" aria-hidden="true">
                    {icon}
                  </span>
                  {label}
                </button>
              ))}
              <div className="block-menu-label">Color</div>
              <div className="flex flex-wrap gap-1 px-2 pb-1">
                <button
                  type="button"
                  aria-label="Default color"
                  title="Default"
                  className="note-swatch"
                  onClick={() =>
                    act((b) => {
                      selectBlockText(b);
                      editor.chain().focus().unsetColor().unsetHighlight().run();
                    })
                  }
                >
                  A
                </button>
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`${c} text`}
                    title={c[0].toUpperCase() + c.slice(1)}
                    className="note-swatch"
                    style={{ color: `var(--note-${c})` }}
                    onClick={() =>
                      act((b) => {
                        selectBlockText(b);
                        editor.chain().focus().setColor(`var(--note-${c})`).run();
                      })
                    }
                  >
                    A
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      )}
    </>
  );
}
