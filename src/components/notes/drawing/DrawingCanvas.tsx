"use client";

import "@excalidraw/excalidraw/index.css";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { loadExcalidraw, toStored, useDark } from "./theme";

type Lib = Awaited<ReturnType<typeof loadExcalidraw>>;
type Api = Parameters<NonNullable<React.ComponentProps<Lib["Excalidraw"]>["excalidrawAPI"]>>[0];
export type CanvasMode = "inline" | "page" | "full";

const ExpandIcon = ({ out }: { out: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {out ? <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" /> : <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />}
  </svg>
);

// Excalidraw in Reblet's look. It lives in one of three places: a block in a page ("inline"), a whole drawing
// page ("page"), or over the whole screen ("full"). Changes are handed back a moment after you stop drawing;
// anything still waiting is handed back when it closes.
export default function DrawingCanvas({
  elements,
  readOnly,
  mode,
  autoFocus = false,
  onChange,
  onToggleFull,
  onDone,
}: {
  elements: unknown;
  readOnly: boolean;
  mode: CanvasMode;
  autoFocus?: boolean;
  onChange: (elements: unknown[]) => void;
  onToggleFull: () => void;
  // Shown as a Done button when given.
  onDone?: () => void;
}) {
  const dark = useDark();
  const [lib, setLib] = useState<Lib | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  const last = useRef("");
  const timer = useRef<number | null>(null);
  const pending = useRef<unknown[] | null>(null);
  // Excalidraw reports "changes" while it opens a drawing; only what happens after you touch it is saved, so
  // opening a page never writes anything.
  const touched = useRef(false);
  const touch = () => {
    touched.current = true;
  };
  // The shapes this canvas opened with; later changes come from Excalidraw itself.
  const [initial] = useState(() => (Array.isArray(elements) ? elements : []));
  const full = mode === "full";

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  function flush() {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    const next = pending.current;
    pending.current = null;
    setSaving(false);
    if (next) {
      try {
        onChangeRef.current(next);
      } catch {
        // The block was removed while its canvas was open; there's nowhere left to save to.
      }
    }
  }

  useEffect(() => {
    let cancelled = false;
    loadExcalidraw()
      .then((m) => !cancelled && setLib(m))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      // Closed some other way (scrolled away, page changed) with changes still waiting: hand them back once
      // React is done unmounting.
      if (timer.current) window.clearTimeout(timer.current);
      const next = pending.current;
      pending.current = null;
      if (next)
        queueMicrotask(() => {
          try {
            onChangeRef.current(next);
          } catch {}
        });
    };
  }, []);

  useEffect(() => {
    if (!full) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [full]);

  // In a page, a plain scroll keeps scrolling the page; pinch or Ctrl/⌘ + scroll zooms the drawing.
  useEffect(() => {
    const el = box.current;
    if (mode !== "inline" || !el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation();
    };
    el.addEventListener("wheel", onWheel, { capture: true });
    return () => el.removeEventListener("wheel", onWheel, { capture: true });
  }, [mode, lib]);

  function fitToView(api: Api) {
    if (!api.getSceneElements().length) return;
    api.scrollToContent(undefined, {
      fitToViewport: true,
      viewportZoomFactor: 0.94,
      animate: false,
      maxZoom: 1,
      canvasOffsets: { top: 72, bottom: 64, left: 16, right: 16 },
    });
  }

  const W = lib?.WelcomeScreen;
  const M = lib?.MainMenu;
  const roundButton =
    "flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--island-bg-color)] text-[var(--color-on-surface)] shadow-[var(--shadow-island)] transition-colors hover:bg-[var(--color-surface-high)]";

  const canvas = failed ? (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-[15px] text-gray-500 dark:text-zinc-400">The drawing tools couldn&apos;t load. Check your connection and try again.</p>
    </div>
  ) : !lib || !W || !M ? (
    <div className="flex h-full items-center justify-center" aria-busy="true">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-[#1d9bf0] dark:border-zinc-700" />
    </div>
  ) : (
    <lib.Excalidraw
      initialData={{
        elements: lib.restoreElements(initial as Parameters<Lib["restoreElements"]>[0], null),
        // Excalidraw darkens the canvas itself in dark mode, so the stored background stays white.
        appState: { viewBackgroundColor: "#ffffff", currentItemFontFamily: 5 },
      }}
      excalidrawAPI={(api) => {
        // Open with the whole drawing in view and centred, clear of the toolbar and zoom buttons, never past 100%.
        requestAnimationFrame(() => fitToView(api));
      }}
      theme={dark ? "dark" : "light"}
      viewModeEnabled={readOnly}
      autoFocus={autoFocus || full}
      name="Drawing"
      UIOptions={{
        canvasActions: { loadScene: false, saveToActiveFile: false, export: false, toggleTheme: null, changeViewBackgroundColor: false, clearCanvas: !readOnly, saveAsImage: true },
        tools: { image: false },
      }}
      renderTopRightUI={() => (
        <div className="flex items-center gap-2" style={{ fontFamily: "var(--ui-font)" }}>
          {!readOnly && (
            <span className="hidden text-[13px] text-[#8b98a5] md:inline" aria-live="polite">
              {saving ? "Saving…" : "Saved"}
            </span>
          )}
          <button type="button" onClick={() => (flush(), onToggleFull())} aria-label={full ? "Exit full screen" : "Full screen"} title={full ? "Exit full screen" : "Full screen"} className={roundButton}>
            <ExpandIcon out={full} />
          </button>
          {onDone && (
            <button
              type="button"
              onClick={() => (flush(), onDone())}
              className="h-9 cursor-pointer rounded-full bg-[#0f1419] px-5 text-sm font-bold text-white transition-colors hover:bg-[#272c30] dark:bg-white dark:text-[#0f1419] dark:hover:bg-[#d7dbdc]"
            >
              Done
            </button>
          )}
        </div>
      )}
      onChange={(els) => {
        if (readOnly) return;
        const stored = toStored(els);
        const key = JSON.stringify(stored);
        if (key === last.current) return;
        last.current = key;
        if (!touched.current) return;
        pending.current = stored;
        setSaving(true);
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(flush, 500);
      }}
    >
      <M>
        <M.DefaultItems.SaveAsImage />
        <M.DefaultItems.SearchMenu />
        <M.DefaultItems.Help />
        {!readOnly && <M.DefaultItems.ClearCanvas />}
        <M.Separator />
        <M.Item onSelect={() => (flush(), onToggleFull())}>{full ? "Exit full screen" : "Full screen"}</M.Item>
      </M>
      {!readOnly && (
        <W>
          <W.Center>
            <W.Center.Heading>Pick a tool above and start drawing. It saves as you go.</W.Center.Heading>
          </W.Center>
        </W>
      )}
    </lib.Excalidraw>
  );

  if (!full)
    return (
      <div ref={box} onPointerDownCapture={touch} onKeyDownCapture={touch} className={`reblet-draw ${mode === "inline" ? "drawing-live" : "h-full w-full"}`}>
        {canvas}
      </div>
    );

  return createPortal(
    <div onPointerDownCapture={touch} onKeyDownCapture={touch} className="reblet-draw fixed inset-0 z-[95] bg-white dark:bg-[#0f1113]" role="dialog" aria-modal="true" aria-label="Drawing">
      {canvas}
    </div>,
    document.body,
  );
}
