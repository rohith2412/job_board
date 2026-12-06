"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { loadExcalidraw, useDark } from "./theme";

// A still picture of a drawing, made in the browser from its saved shapes. With `fit`, it fills the width it's given
// instead of keeping the size it was drawn at.
export default function DrawingPreview({ elements, className = "", fit = false }: { elements: unknown; className?: string; fit?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const dark = useDark();
  const [failed, setFailed] = useState(false);
  const list = useMemo(() => (Array.isArray(elements) ? elements : []), [elements]);

  useEffect(() => {
    if (!list.length) return;
    let cancelled = false;
    loadExcalidraw()
      .then(async ({ exportToSvg, restoreElements }) => {
        const svg = await exportToSvg({
          elements: restoreElements(list as Parameters<typeof restoreElements>[0], null),
          appState: { exportBackground: false, exportWithDarkMode: dark },
          files: null,
          exportPadding: 20,
        });
        if (cancelled || !ref.current) return;
        // Shown at the size it was drawn, shrinking only to fit the page.
        // The site's `* { font-family: inherit }` would beat the SVG's own font attribute, so pin it inline.
        svg.querySelectorAll("text").forEach((t: SVGTextElement) => {
          const family = t.getAttribute("font-family");
          if (family) t.style.fontFamily = family;
        });
        if (fit) {
          svg.style.width = "100%";
          svg.style.height = "auto";
        }
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "Drawing");
        ref.current.replaceChildren(svg);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [list, dark, fit]);

  if (!list.length) return null;
  if (failed) return <p className="py-10 text-center text-sm text-gray-500 dark:text-zinc-400">This drawing couldn&apos;t be shown.</p>;
  return <div ref={ref} className={`drawing-preview ${fit ? "drawing-fit" : ""} ${className}`} />;
}
