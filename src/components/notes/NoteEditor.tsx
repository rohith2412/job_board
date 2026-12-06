"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent, type Range } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { FileHandler } from "@tiptap/extension-file-handler";
import { noteExtensions, NOTE_COLORS } from "@/lib/notes-schema";
import { parseYouTube } from "@/lib/youtube";
import { LiveCodeBlock, LiveDrawing, LivePageLink, NOTE_ACTION_EVENT, SlashCommand, type NoteActionDetail } from "./extensions";
import BlockHandle from "./BlockHandle";
import { pickFile, uploadPhoto, uploadVideo } from "./uploads";
import { useNotes } from "./NotesContext";
import AiAssist, { Sparkle, type AiTarget } from "./AiAssist";

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/heic", "image/heif", "image/avif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

// Files dropped or pasted into the editor are handed to the page, which uploads them.
const FILES_EVENT = "rb:notes-files";
type FilesDetail = { editor: Editor; files: File[]; pos?: number };
const sendFiles = (editor: Editor, files: File[], pos?: number) => window.dispatchEvent(new CustomEvent<FilesDetail>(FILES_EVENT, { detail: { editor, files, pos } }));

function MarkButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full px-2 text-sm transition-colors ${
        active ? "bg-gray-900 text-white dark:bg-white dark:text-black" : "text-gray-700 hover:bg-gray-100 dark:text-zinc-200 dark:hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

// Bold, italic and friends for the selected text, colors, and links.
function FormatMenu({ editor }: { editor: Editor }) {
  const [panel, setPanel] = useState<"link" | "color" | "ai" | null>(null);
  const [aiTarget, setAiTarget] = useState<AiTarget | null>(null);
  const [url, setUrl] = useState("");
  const marks = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      color: (e.getAttributes("textStyle").color as string | undefined) ?? "",
      highlight: (e.getAttributes("highlight").color as string | undefined) ?? "",
    }),
  });

  function saveLink() {
    const href = url.trim();
    const chain = editor.chain().focus().extendMarkRange("link");
    if (!href) chain.unsetLink().run();
    else chain.setLink({ href: /^([a-z]+:|\/)/i.test(href) ? href : `https://${href}` }).run();
    setPanel(null);
  }

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: "top", offset: 8, flip: true, shift: { padding: 12 }, onHide: () => setPanel(null) }}
      shouldShow={({ editor: e, state }) =>
        e.isEditable && !state.selection.empty && !(state.selection as { node?: unknown }).node && !e.isActive("codeBlock")
      }
      className="note-bubble"
    >
      {panel === "ai" && aiTarget ? (
        <AiAssist editor={editor} target={aiTarget} onClose={() => setPanel(null)} />
      ) : panel === "link" ? (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            saveLink();
          }}
        >
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setPanel(null)}
            placeholder="Paste a link"
            className="h-8 w-60 rounded-full bg-gray-100 px-2 text-sm text-gray-900 outline-none dark:bg-white/10 dark:text-zinc-100"
          />
          <button type="submit" className="h-8 cursor-pointer rounded-full px-2 text-sm font-semibold text-gray-900 hover:bg-gray-100 dark:text-white dark:hover:bg-white/10">
            {url.trim() ? "Save" : "Remove"}
          </button>
        </form>
      ) : panel === "color" ? (
        <div className="w-[232px] p-1">
          <div className="px-1 pb-1 text-[11px] font-medium text-gray-400 dark:text-zinc-500">Text color</div>
          <div className="grid grid-cols-5 gap-1">
            <button type="button" title="Default" className="note-swatch" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().unsetColor().run()}>
              A
            </button>
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                title={c[0].toUpperCase() + c.slice(1)}
                aria-pressed={marks.color === `var(--note-${c})`}
                className="note-swatch"
                style={{ color: `var(--note-${c})` }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor.chain().focus().setColor(`var(--note-${c})`).run()}
              >
                A
              </button>
            ))}
          </div>
          <div className="px-1 pb-1 pt-2 text-[11px] font-medium text-gray-400 dark:text-zinc-500">Background</div>
          <div className="grid grid-cols-5 gap-1">
            <button type="button" title="No background" className="note-swatch" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().unsetHighlight().run()}>
              A
            </button>
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                title={`${c[0].toUpperCase() + c.slice(1)} background`}
                aria-pressed={marks.highlight === `var(--note-${c}-bg)`}
                className="note-swatch"
                style={{ background: `var(--note-${c}-bg)` }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor.chain().focus().setHighlight({ color: `var(--note-${c}-bg)` }).run()}
              >
                A
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const { from, to } = editor.state.selection;
              setAiTarget({ from, to, selection: true });
              setPanel("ai");
            }}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2 text-sm font-medium text-[#7c3aed] hover:bg-violet-50 dark:text-[#a78bfa] dark:hover:bg-violet-500/10"
          >
            <Sparkle /> Ask AI
          </button>
          <span className="mx-0.5 h-5 w-px bg-gray-200 dark:bg-zinc-700" aria-hidden="true" />
          <MarkButton label="Bold" active={marks.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
            <b>B</b>
          </MarkButton>
          <MarkButton label="Italic" active={marks.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <i className="font-serif">i</i>
          </MarkButton>
          <MarkButton label="Underline" active={marks.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <u>U</u>
          </MarkButton>
          <MarkButton label="Strikethrough" active={marks.strike} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <s>S</s>
          </MarkButton>
          <MarkButton label="Inline code" active={marks.code} onClick={() => editor.chain().focus().toggleCode().run()}>
            <span className="font-mono text-xs">{"</>"}</span>
          </MarkButton>
          <span className="mx-0.5 h-5 w-px bg-gray-200 dark:bg-zinc-700" aria-hidden="true" />
          <MarkButton label="Color" active={Boolean(marks.color || marks.highlight)} onClick={() => setPanel("color")}>
            <span className="flex items-center gap-0.5">
              <span style={{ color: marks.color || undefined, background: marks.highlight || undefined }} className="rounded px-0.5 font-semibold">
                A
              </span>
              <svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M4 8l8 8 8-8z" />
              </svg>
            </span>
          </MarkButton>
          <MarkButton
            label="Link"
            active={marks.link}
            onClick={() => {
              setUrl(marks.href);
              setPanel("link");
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7" />
            </svg>
          </MarkButton>
        </>
      )}
    </BubbleMenu>
  );
}

// Asks for a YouTube link to embed.
function YouTubeDialog({ onDone }: { onDone: (url: string | null) => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/30 px-4 pt-[20vh]" onMouseDown={(e) => e.target === e.currentTarget && onDone(null)}>
      <form
        className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
        onSubmit={(e) => {
          e.preventDefault();
          if (!parseYouTube(url.trim())) return setError("That isn't a YouTube link");
          onDone(url.trim());
        }}
      >
        <label className="text-sm font-semibold text-gray-900 dark:text-white" htmlFor="yt-url">
          Embed a YouTube video
        </label>
        <input
          id="yt-url"
          autoFocus
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => e.key === "Escape" && onDone(null)}
          placeholder="https://www.youtube.com/watch?v=…"
          className="mt-2 h-10 w-full rounded-full border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-gray-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
        {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
        <div className="mt-3 flex justify-end gap-2">
          <button type="button" onClick={() => onDone(null)} className="h-9 cursor-pointer rounded-full px-3 text-sm text-gray-600 hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-white/10">
            Cancel
          </button>
          <button type="submit" className="h-9 cursor-pointer rounded-full bg-gray-900 px-4 text-sm font-semibold text-white hover:bg-gray-800 dark:bg-white dark:text-black">
            Embed
          </button>
        </div>
      </form>
    </div>
  );
}

type Upload = { id: number; name: string; progress: number | null };
let uploadSeq = 0;

export type EditorHandle = { editor: Editor | null };

// The page's content: blocks, "/" commands, the block handle, the selection toolbar, and photo/video uploads.
export default function NoteEditor({
  initial,
  readOnly,
  label,
  onChange,
  onNewPage,
  editorRef,
}: {
  initial: JSONContent | null;
  readOnly: boolean;
  label: string;
  onChange: (doc: JSONContent) => void;
  onNewPage: (editor: Editor, range: Range) => void;
  editorRef: React.RefObject<Editor | null>;
}) {
  const { say } = useNotes();
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });
  const wrapRef = useRef<HTMLDivElement>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [embed, setEmbed] = useState<{ editor: Editor; range: Range } | null>(null);
  const [ai, setAi] = useState<{ at: number; top: number; left: number } | null>(null);
  const aiRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    content: initial ?? undefined,
    extensions: [
      ...noteExtensions({ pageLink: LivePageLink, codeBlock: LiveCodeBlock, drawing: LiveDrawing }),
      Placeholder.configure({
        includeChildren: true,
        placeholder: ({ node }) => {
          if (node.type.name === "heading") return `Heading ${node.attrs.level}`;
          if (node.type.name === "detailsSummary") return "Toggle";
          return "Write something, or press '/' for commands";
        },
      }),
      CharacterCount,
      SlashCommand,
      FileHandler.configure({
        allowedMimeTypes: [...PHOTO_TYPES, ...VIDEO_TYPES],
        consumePasteEvent: true,
        onDrop: (e, files, pos) => sendFiles(e, files, pos),
        onPaste: (e, files) => sendFiles(e, files),
      }),
    ],
    editorProps: { attributes: { class: "notes-editor", "aria-label": label } },
    onUpdate: ({ editor: e }) => onChangeRef.current(e.getJSON()),
  });

  useEffect(() => {
    editorRef.current = editor;
    return () => {
      editorRef.current = null;
    };
  }, [editor, editorRef]);

  useEffect(() => {
    editor?.setEditable(!readOnly);
  }, [editor, readOnly]);

  const insertFiles = useCallback(
    async (target: Editor, files: File[], pos?: number) => {
      for (const file of files) {
        const video = VIDEO_TYPES.includes(file.type);
        if (!video && !file.type.startsWith("image/")) {
          say("Only photos and videos can be added here");
          continue;
        }
        const id = ++uploadSeq;
        setUploads((u) => [...u, { id, name: file.name, progress: video ? 0 : null }]);
        try {
          const node = video
            ? await uploadVideo(file, (p) => setUploads((u) => u.map((x) => (x.id === id ? { ...x, progress: p } : x)))).then((v) => ({
                type: "video",
                attrs: { src: v.url, width: v.width, height: v.height },
              }))
            : await uploadPhoto(file).then((p) => ({ type: "image", attrs: { src: p.url, alt: file.name.replace(/\.[^.]+$/, "") } }));
          if (target.isDestroyed) return;
          const at = pos !== undefined ? Math.min(pos, target.state.doc.content.size) : target.state.selection.to;
          target.chain().focus().insertContentAt(at, [node, { type: "paragraph" }]).run();
        } catch (e) {
          say(e instanceof Error ? e.message : "Couldn't upload that file");
        } finally {
          setUploads((u) => u.filter((x) => x.id !== id));
        }
      }
    },
    [say]
  );

  useEffect(() => {
    const onFiles = (e: Event) => {
      const d = (e as CustomEvent<FilesDetail>).detail;
      if (d.editor === editor) insertFiles(d.editor, d.files, d.pos);
    };
    const onAction = async (e: Event) => {
      const { editor: from, range, action } = (e as CustomEvent<NoteActionDetail>).detail;
      if (from !== editor) return;
      if (action === "page") return onNewPage(from, range);
      from.chain().focus().deleteRange(range).run();
      if (action === "youtube") return setEmbed({ editor: from, range: { from: range.from, to: range.from } });
      if (action === "ai") {
        const at = from.state.selection.from;
        const c = from.view.coordsAtPos(at);
        return setAi({ at, top: Math.min(c.bottom + 8, window.innerHeight - 380), left: Math.max(12, Math.min(c.left, window.innerWidth - 360)) });
      }
      const file = await pickFile(action === "image" ? PHOTO_TYPES.join(",") : VIDEO_TYPES.join(","));
      if (file) insertFiles(from, [file], range.from);
    };
    window.addEventListener(FILES_EVENT, onFiles);
    window.addEventListener(NOTE_ACTION_EVENT, onAction);
    return () => {
      window.removeEventListener(FILES_EVENT, onFiles);
      window.removeEventListener(NOTE_ACTION_EVENT, onAction);
    };
  }, [editor, insertFiles, onNewPage]);

  useEffect(() => {
    if (!ai) return;
    const onDown = (e: MouseEvent) => !aiRef.current?.contains(e.target as Node) && setAi(null);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [ai]);

  if (!editor) return <div className="h-40" />;
  return (
    <div ref={wrapRef} className="relative">
      <EditorContent editor={editor} />
      <FormatMenu editor={editor} />
      {!readOnly && <BlockHandle editor={editor} wrapper={wrapRef} />}
      {uploads.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2" aria-live="polite">
          {uploads.map((u) => (
            <div key={u.id} className="flex w-72 items-center gap-3 rounded-2xl border border-gray-200 bg-white px-3 py-2 text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900 dark:border-zinc-600 dark:border-t-white" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-gray-900 dark:text-zinc-100">Uploading {u.name}</span>
                {u.progress !== null && (
                  <span className="mt-1 block h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
                    <span className="block h-full bg-gray-900 transition-[width] dark:bg-white" style={{ width: `${Math.round(u.progress * 100)}%` }} />
                  </span>
                )}
              </span>
              {u.progress !== null && <span className="text-xs tabular-nums text-gray-500 dark:text-zinc-400">{Math.round(u.progress * 100)}%</span>}
            </div>
          ))}
        </div>
      )}
      {ai && (
        <div ref={aiRef} className="note-popover fixed" style={{ top: ai.top, left: ai.left }}>
          <AiAssist editor={editor} target={{ from: ai.at, to: ai.at, selection: false }} onClose={() => setAi(null)} />
        </div>
      )}
      {embed && (
        <YouTubeDialog
          onDone={(url) => {
            const target = embed;
            setEmbed(null);
            if (!url || target.editor.isDestroyed) return;
            const video = parseYouTube(url);
            target.editor
              .chain()
              .focus()
              .insertContentAt(Math.min(target.range.from, target.editor.state.doc.content.size), [
                { type: "youtube", attrs: { src: video?.url ?? url, start: video?.start ?? 0 } },
                { type: "paragraph" },
              ])
              .run();
          }}
        />
      )}
    </div>
  );
}
