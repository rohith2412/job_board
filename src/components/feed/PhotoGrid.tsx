"use client";
/* eslint-disable @next/next/no-img-element -- feed photos are pre-sized WebP files on R2 */

import { useEffect, useState } from "react";
import type { PostImage } from "@/models/Post";

// 1 photo: natural shape (capped); 2: side by side; 3: one tall + two stacked; 4: a 2x2 grid. Tap opens full screen.
export default function PhotoGrid({ images }: { images: PostImage[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  const one = images.length === 1;

  return (
    <>
      <div
        className={`mt-3 grid gap-0.5 overflow-hidden rounded-2xl border border-gray-200 dark:border-zinc-800 ${
          one ? "" : "aspect-[16/10] grid-cols-2"
        } ${images.length >= 3 ? "grid-rows-2" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {images.map((img, i) => (
          <button
            key={img.url}
            onClick={() => setOpen(i)}
            aria-label={`Open photo ${i + 1} of ${images.length}`}
            className={`relative block min-h-0 overflow-hidden bg-gray-100 cursor-zoom-in dark:bg-[#0f1113] ${images.length === 3 && i === 0 ? "row-span-2" : ""}`}
          >
            <img
              src={img.url}
              alt=""
              width={img.width}
              height={img.height}
              loading="lazy"
              className={one ? "max-h-[32rem] w-full object-cover" : "h-full w-full object-cover"}
              style={one ? { aspectRatio: `${Math.max(img.width / img.height, 0.8)}` } : undefined}
            />
          </button>
        ))}
      </div>
      {open !== null && <Lightbox images={images} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({ images, index, onIndex, onClose }: { images: PostImage[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex((index + 1) % images.length);
      if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, images.length, onClose, onIndex]);

  const img = images[index];
  return (
    <div role="dialog" aria-label="Photo" className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90" onClick={onClose}>
      <img src={img.url} alt="" className="max-h-[90vh] max-w-[94vw] object-contain" onClick={(e) => e.stopPropagation()} />
      <button onClick={onClose} aria-label="Close" className="absolute right-4 top-[max(16px,env(safe-area-inset-top))] rounded-full bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
      </button>
      {images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length); }}
            aria-label="Previous photo"
            className="absolute left-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length); }}
            aria-label="Next photo"
            className="absolute right-3 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 cursor-pointer"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </button>
          <p className="absolute bottom-[max(16px,env(safe-area-inset-bottom))] text-sm text-white/70">{index + 1} / {images.length}</p>
        </>
      )}
    </div>
  );
}
