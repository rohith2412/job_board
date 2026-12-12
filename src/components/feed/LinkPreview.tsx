"use client";
/* eslint-disable @next/next/no-img-element -- preview images come from the linked site */

import { useEffect, useState } from "react";
import type { LinkPreview as Preview } from "@/lib/link-preview";

// The card under a post with a link: the page's image, site, title and description. Nothing shows if the page has none.
export default function LinkPreview({ postId, href }: { postId: string; href: string }) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [imageOk, setImageOk] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/feed/posts/${postId}/link-preview?u=${encodeURIComponent(href)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !cancelled && setPreview(d?.preview ?? null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [postId, href]);

  if (!preview) return null;
  const domain = (() => {
    try {
      return new URL(href).hostname.replace(/^www\./, "");
    } catch {
      return preview.site;
    }
  })();
  const image = preview.image && imageOk ? preview.image : "";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow ugc"
      onClick={(e) => e.stopPropagation()}
      className={`mt-3 block overflow-hidden rounded-2xl border border-gray-200 transition-colors hover:bg-gray-50 dark:border-zinc-800 dark:hover:bg-white/[0.03] ${image ? "" : "flex items-stretch"}`}
    >
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImageOk(false)}
          className="aspect-[1.91/1] w-full border-b border-gray-200 bg-gray-100 object-cover dark:border-zinc-800 dark:bg-zinc-800"
        />
      ) : (
        <span aria-hidden="true" className="flex w-20 shrink-0 items-center justify-center border-r border-gray-200 bg-gray-50 text-gray-400 dark:border-zinc-800 dark:bg-white/[0.03] dark:text-zinc-500">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
          </svg>
        </span>
      )}
      <span className="block min-w-0 px-3.5 py-2.5">
        <span className="block truncate text-[13px] text-gray-500 dark:text-zinc-400">{domain}</span>
        <span className="mt-0.5 line-clamp-2 block text-[15px] font-semibold leading-snug text-gray-900 dark:text-white">{preview.title}</span>
        {preview.description && <span className="mt-0.5 line-clamp-2 block text-sm text-gray-500 dark:text-zinc-400">{preview.description}</span>}
      </span>
    </a>
  );
}
