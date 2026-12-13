"use client";

import { useEffect, useState } from "react";

// True while the reader is scrolling down through the feed, so a sticky header can slide away and give the posts
// the room; any scroll back up, or reaching the top, brings it back. Small jitters are ignored.
export function useHideOnScroll(enabled = true) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - last;
      if (y < 80) setHidden(false);
      else if (delta > 8) setHidden(true);
      else if (delta < -8) setHidden(false);
      else return;
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      setHidden(false);
    };
  }, [enabled]);
  return enabled && hidden;
}
