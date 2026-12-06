"use client";
/* eslint-disable @next/next/no-img-element -- YouTube's own thumbnail, served from i.ytimg.com */

import { useState } from "react";
import { youtubeEmbedUrl, youtubeThumbnail, type YouTubeVideo } from "@/lib/youtube";

// Shows the video's thumbnail and loads YouTube's player only when tapped, so a feed full of videos stays fast
// and YouTube sets no cookies until someone chooses to watch (privacy-enhanced youtube-nocookie.com player).
export default function YouTubeEmbed({ video, onRemove }: { video: YouTubeVideo; onRemove?: () => void }) {
  const [playing, setPlaying] = useState(false);
  const frame = video.short ? "mx-auto aspect-[9/16] max-h-[560px] max-w-[315px]" : "aspect-video w-full";
  const src = `${youtubeEmbedUrl(video.id)}?autoplay=1&rel=0&playsinline=1${video.start ? `&start=${video.start}` : ""}`;

  return (
    <div className="relative mt-3" onClick={(e) => e.stopPropagation()}>
      <div className={`relative overflow-hidden rounded-2xl border border-gray-200 bg-black dark:border-zinc-800 ${frame}`}>
        {playing ? (
          <iframe
            src={src}
            title="YouTube video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="absolute inset-0 h-full w-full"
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} aria-label="Play YouTube video" className="group absolute inset-0 h-full w-full cursor-pointer">
            <img src={youtubeThumbnail(video.id)} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-black/10 transition-colors group-hover:bg-black/20" />
            <span className="absolute left-1/2 top-1/2 flex h-12 w-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl bg-[#ff0033] shadow-lg transition-transform group-hover:scale-105">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="white" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
            <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">YouTube</span>
          </button>
        )}
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove video"
          className="absolute -right-2 -top-2 rounded-full bg-gray-900 p-1.5 text-white ring-2 ring-white hover:bg-black cursor-pointer dark:bg-zinc-700 dark:ring-[#0f1113] dark:hover:bg-zinc-600"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
        </button>
      )}
    </div>
  );
}
