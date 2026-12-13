"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// iPhone Safari zooms the page in whenever you tap a text box whose text is under 16px, and stays zoomed. Adding
// maximum-scale=1 to the viewport stops that, and iOS still lets people pinch to zoom. It's applied on iOS only:
// Android doesn't zoom into text boxes, and there the same setting would block pinch zoom. Re-checked after each
// navigation in case the viewport tag is rewritten.
export default function IosInputZoomFix() {
  const pathname = usePathname();
  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!ios) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (meta && !/maximum-scale/.test(meta.content)) meta.content = `${meta.content}, maximum-scale=1`;
  }, [pathname]);
  return null;
}
